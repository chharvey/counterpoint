(func $List.count (export "List#count") (param $list (ref $List)) (result i32)
	(struct.get $List $size (local.get $list))
)



;; Reallocates a List’s internal array as needed, adjusting for size.
;; The List’s items are copied over to the new array, preserving the order from the original array.
(func $!List.adjust-capacity (param $list (ref $List)) (param $capacity i32)
	;; the given List’s original internal array.
	(local $orig (ref $ListArray))
	;; copy of the List’s entries, to be used as the List’s new internal array.
	(local $copy (ref $ListArray))

	(local.set $orig (struct.get $List $array (local.get $list)))
	(local.set $copy (array.new_default $ListArray (local.get $capacity)))

	;; we can use `(array.copy)` because all items are front-packed contiguously and we must preserve order
	(array.copy $ListArray $ListArray
		(local.get $copy)
		(i32.const 0)
		(local.get $orig)
		(i32.const 0)
		(array.len (local.get $orig))
	)

	(struct.set $List $array (local.get $list) (local.get $copy))
)



;; NOTE: will be called by the CPL `List` class’s methods.
(func $List.has-index (param $list (ref $List)) (param $index i32) (result i32)
	(i32.lt_u (local.get $index) (call $List.count (local.get $list)))
)



(func $List.get (export "List#get") (param $list (ref $List)) (param $index i32) (result (ref $Value))
	;; item at the specified index.
	(local $item (ref null $Value))
	(local.set $item (array.get $ListArray (struct.get $List $array (local.get $list)) (local.get $index)))
	(if
		(i32.eqz (ref.is_null (local.get $item)))
		(then (return (ref.as_non_null (local.get $item))))
	)
	(unreachable)
)



(func $List.set (export "List#set") (param $list (ref $List)) (param $index i32) (param $value (ref $Value))
	;; item at the specified index.
	(local $item (ref null $Value))
	;; new size of the List.
	(local $new-size i32)
	;; capacity needed for adjustment.
	(local $new-capacity i32)

	(if
		(i32.gt_u (local.get $index) (struct.get $List $size (local.get $list)))
		(then (unreachable))
	)

	(local.set $item (array.get $ListArray (struct.get $List $array (local.get $list)) (local.get $index)))
	(local.set $new-size (i32.add (struct.get $List $size (local.get $list)) (i32.const 1)))

	(if
		(ref.is_null (local.get $item))
		(then
			(local.set $new-capacity (call $util:capacity-needed (local.get $new-size)))
			(if
				(i32.lt_u (array.len (struct.get $List $array (local.get $list))) (local.get $new-capacity))
				(then (call $!List.adjust-capacity (local.get $list) (local.get $new-capacity)))
			)
			;; set this after adjusting, to mirror `$Dict.set`
			(struct.set $List $size (local.get $list) (local.get $new-size))
		)
	)
	(array.set $ListArray
		(struct.get $List $array (local.get $list))
		(local.get $index)
		(local.get $value)
	)
)



(func $List.delete (export "List#delete") (param $list (ref $List)) (param $index i32) (result (ref $Value))
	;; the given List’s internal array.
	(local $internal (ref $ListArray))
	;; item at the specified index.
	(local $item (ref $Value))
	;; new size of the List.
	(local $new-size i32)

	(if
		(i32.ge_u (local.get $index) (struct.get $List $size (local.get $list)))
		(then (unreachable))
	)

	(local.set $internal (struct.get $List $array (local.get $list)))
	(local.set $item     (ref.as_non_null (array.get $ListArray (local.get $internal) (local.get $index))))
	(local.set $new-size (i32.sub (struct.get $List $size (local.get $list)) (i32.const 1)))

	;; leftward shift (destination index <= source index) is safe
	(array.copy $ListArray $ListArray
		(local.get $internal)
		(local.get $index)
		(local.get $internal)
		(i32.add (local.get $index) (i32.const 1))
		(i32.sub (i32.sub (array.len (local.get $internal)) (local.get $index)) (i32.const 1))
	)
	;; the last item is a left-over duplicate; nullify it
	(array.set $ListArray
		(local.get $internal)
		(local.get $new-size)
		(ref.null $Value)
	)
	;; decrement the List size because it doesn’t happen in `$!List.adjust-capacity`
	(struct.set $List $size (local.get $list) (local.get $new-size))
	;; capacity adjustment does not occur here. only on insertion.

	(local.get $item)
)



(func $List.copy-from-tuple (export "List#copyFromTuple") (param $dest (ref $List)) (param $src (ref $Tuple))
	(local $dest-internal (ref $ListArray))

	(local.set $dest-internal (struct.get $List $array (local.get $dest)))

	(call $!List.adjust-capacity (local.get $dest) (call $util:capacity-needed (array.len (local.get $src))))
	(array.copy $ListArray $Tuple
		(local.get $dest-internal)
		(i32.const 0)
		(local.get $src)
		(i32.const 0)
		(array.len (local.get $src))
	)
)
(func $List.copy-from-list (export "List#copyFromList") (param $dest (ref $List)) (param $src (ref $List))
	(local $dest-internal (ref $ListArray))
	(local $src-internal  (ref $ListArray))

	(local.set $dest-internal (struct.get $List $array (local.get $dest)))
	(local.set $src-internal  (struct.get $List $array (local.get $src)))

	(call $!List.adjust-capacity (local.get $dest) (array.len (local.get $src-internal)))
	(array.copy $ListArray $ListArray
		(local.get $dest-internal)
		(i32.const 0)
		(local.get $src-internal)
		(i32.const 0)
		(array.len (local.get $src-internal))
	)
)



(func $List.fill-from-set (export "List#fillFromSet") (param $dest (ref $List)) (param $src (ref $Map))
	(local $src-internal (ref $MapArray))
	(local $j            i32)
	(local $i            i32)
	(local $item         (ref null $Case))

	(local.set $src-internal (struct.get $Map $array (local.get $src)))
	(local.set $j (i32.const 0))

	(block $exit
		(local.set $i (i32.const 0))
		(loop $repeat
			(br_if $exit (i32.ge_u (local.get $i) (array.len (local.get $src-internal))))
			(local.set $item (array.get $MapArray (local.get $src-internal) (local.get $i)))
			(if
				(i32.eqz (ref.is_null (local.get $item)))
				(then
					(call $List.set (local.get $dest) (local.get $j) (struct.get $Case $ant (local.get $item)))
					(local.set $j (i32.add (local.get $j) (i32.const 1)))
				)
			)
			(local.set $i (i32.add (local.get $i) (i32.const 1)))
			(br $repeat)
		)
	)
)
