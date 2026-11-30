(func $Map.count (export "Map#count") (param $map (ref $Map)) (result i32)
	;; the return value, the number of live elements.
	(local $count i32)
	;; the Map’s internal array.
	(local $internal (ref $MapArray))
	;; index of iteration.
	(local $i i32)
	;; object of iteration.
	(local $case (ref null $Case))

	(local.set $count    (i32.const 0))
	(local.set $internal (struct.get $Map $array (local.get $map)))

	(block $exit
		(local.set $i (i32.const 0))
		(loop $repeat
			(br_if $exit (i32.ge_u (local.get $i) (array.len (local.get $internal))))
			(local.set $case (array.get $MapArray (local.get $internal) (local.get $i)))
			;; if the case is “live”, increment the count
			(if
				(i32.and
					(i32.eqz (ref.is_null (local.get $case)))
					(i32.eqz (ref.eq (local.get $case) (global.get $Case.TOMBSTONE)))
				)
				(then (local.set $count (i32.add (local.get $count) (i32.const 1))))
			)
			(local.set $i (i32.add (local.get $i) (i32.const 1)))
			(br $repeat)
		)
	)
	(local.get $count)
)



(func $Map.find (export "Map#find") (param $map (ref $Map)) (param $ant (ref $Value)) (result i32 (ref null $Case))
	;; the given Map’s internal array.
	(local $internal (ref $MapArray))
	;; the length of the array. constant.
	(local $ARRLEN i32)
	;; index of the array to retrieve from. increments on each loop until an entry or null is found.
	(local $index i32)
	;; case at the specified index.
	(local $case (ref null $Case))
	;; the index and object of the first tombstone we’ve passed, if any.
	;; if the ant is not in the Map and `$tombcase` is set,
	;; return it and `$tombidx` instead of the current prop and index of iteration.
	;; this will tell callers of `$Map.set` that we’re reusing a tombstone, so incrementing `$size` should not be done.
	(local $tombidx  i32)
	(local $tombcase (ref null $Case))

	(local.set $internal (struct.get $Map $array (local.get $map)))
	(local.set $ARRLEN   (array.len (local.get $internal)))
	(local.set $index    (call $util:mod (i32.wrap_i64 (call $Value.hash (local.get $ant))) (local.get $ARRLEN))) ;; will trap if ARRLEN == 0
	(local.set $tombidx  (i32.const -1))
	(local.set $tombcase (ref.null $Case))

	(loop $repeat
		(local.set $case (array.get $MapArray (local.get $internal) (local.get $index)))
		;; if the current case is null, the key is definitely not in the Map.
		;; if we’ve passed a tombstone, return it and its index.
		;; otherwise, return the current null case and its index.
		(if
			(ref.is_null (local.get $case))
			(then (return (if (result i32 (ref null $Case))
				(ref.is_null (local.get $tombcase))
				(then (local.get $index)   (local.get $case))
				(else (local.get $tombidx) (local.get $tombcase))
			)))
		)
		;; if the antecedents match, we have our result.
		(if
			(call $Value.bool-to-i32 (call $op:id (struct.get $Case $ant (local.get $case)) (local.get $ant)))
			(then (return (local.get $index) (local.get $case)))
		)
		;; if the current case is a tombstone, store it, then continue the search.
		(if
			(ref.eq (local.get $case) (global.get $Case.TOMBSTONE))
			(then
				(local.set $tombidx  (local.get $index))
				(local.set $tombcase (local.get $case))
			)
		)
		;; a load factor is enforced; this guarantees some empty slots, so the loop is guaranteed to terminate
		(local.set $index (call $util:mod (i32.add (local.get $index) (i32.const 1)) (local.get $ARRLEN)))
		(br $repeat)
	)
)
;; find the first entry in the Map that has a “deep-equal” antecedent to the one given
(func $Map.find-eq (export "Map#findEq") (param $map (ref $Map)) (param $ant (ref $Value)) (result (ref null $Case))
	(local $arr  (ref $MapArray))
	(local $i    i32)
	(local $case (ref null $Case))

	(local.set $arr (struct.get $Map $array (local.get $map)))

	(block $exit
		(local.set $i (i32.const 0))
		(loop $repeat
			(br_if $exit (i32.ge_u (local.get $i) (array.len (local.get $arr))))
			(local.set $case (array.get $MapArray (local.get $arr) (local.get $i)))

			(if
				(i32.and
					(i32.eqz (ref.is_null (local.get $case)))
					(i32.eqz (ref.eq (local.get $case) (global.get $Case.TOMBSTONE)))
				)
				(then (if
					(call $Value.bool-to-i32 (call $op:eq (struct.get $Case $ant (local.get $case)) (local.get $ant)))
					(then (return (local.get $case)))
				))
			)

			(local.set $i (i32.add (local.get $i) (i32.const 1)))
			(br $repeat)
		)
	)
	(return (ref.null $Case))
)



;; Reallocate a Map’s internal array as needed, adjusting for size.
;; Only the Map’s “live” (non-tombstone) cases are copied over to the new array,
;; according to the usual key hashing and linear probing technique, and its size and count are updated.
;; There is no guarantee the entries’ positioning and/or order will be preserved.
(func $!Map.adjust-capacity (param $map (ref $Map)) (param $capacity i32)
	;; the given Map’s original internal array.
	(local $orig (ref $MapArray))
	;; copy of the Map’s entries, to be used as the Map’s new internal array.
	(local $copy (ref $MapArray))
	;; index of iteration over original array.
	(local $i i32)
	;; case at index $i in original array.
	(local $case (ref null $Case))

	(local.set $orig (struct.get $Map $array (local.get $map)))
	(local.set $copy (array.new_default $MapArray (local.get $capacity)))

	;; we can’t perform a simple `(array.copy)` because hashing could be different
	;; reset the size, incrementing on iteration
	(struct.set $Map $size (local.get $map) (i32.const 0))
	(block $exit
		(local.set $i (i32.const 0))
		(loop $repeat
			(br_if $exit (i32.ge_u (local.get $i) (array.len (local.get $orig))))
			(local.set $case (array.get $MapArray (local.get $orig) (local.get $i)))
			;; if the case is “live”, put it in the copy and increment the size
			(if
				(i32.and
					(i32.eqz (ref.is_null (local.get $case)))
					(i32.eqz (ref.eq (local.get $case) (global.get $Case.TOMBSTONE)))
				)
				(then
					(array.set $MapArray
						(local.get $copy)
						(drop (call $Map.find (local.get $map) (struct.get $Case $ant (local.get $case))))
						(local.get $case)
					)
					(struct.set $Map $size (local.get $map) (i32.add (struct.get $Map $size (local.get $map)) (i32.const 1)))
				)
			)
			(local.set $i (i32.add (local.get $i) (i32.const 1)))
			(br $repeat)
		)
	)

	(struct.set $Map $array (local.get $map) (local.get $copy))
)



;; NOTE: will be called by the CPL `Set` and `Map` classes’ methods.
(func $Map.has-ant (param $map (ref $Map)) (param $ant (ref $Value)) (result i32)
	;; case at the specified antecedent.
	(local $case (ref null $Case))
	(drop (local.set $case (call $Map.find (local.get $map) (local.get $ant))))
	(i32.eqz (i32.or
		(ref.is_null (local.get $case))
		(ref.eq (local.get $case) (global.get $Case.TOMBSTONE))
	))
)



(func $Map.get (export "Map#get") (param $map (ref $Map)) (param $ant (ref $Value)) (result (ref $Value))
	;; case at the specified antecedent.
	(local $case (ref null $Case))
	(drop (local.set $case (call $Map.find (local.get $map) (local.get $ant))))
	(if
		(i32.eqz (i32.or
			(ref.is_null (local.get $case))
			(ref.eq (local.get $case) (global.get $Case.TOMBSTONE))
		))
		(then (return (struct.get $Case $con (local.get $case))))
	)
	(unreachable)
)



(func $Map.set (export "Map#set") (param $map (ref $Map)) (param $ant (ref $Value)) (param $con (ref $Value))
	;; index of the array to set to.
	(local $index i32)
	;; case at the specified antecedent.
	(local $case (ref null $Case))
	;; new size of the Map.
	(local $new-size i32)
	;; capacity needed for adjustment.
	(local $new-capacity i32)

	(local.set $index (local.set $case (call $Map.find (local.get $map) (local.get $ant))))
	(local.set $new-size (i32.add (struct.get $Map $size (local.get $map)) (i32.const 1)))

	;; if prop is null, we’re adding a new entry. update the capacity, reallocate if necessary, then increment the size.
	;; else if prop is a tombstone or alive, just replace it without incrementing the size.
	(if
		(ref.is_null (local.get $case))
		(then
			(local.set $new-capacity (call $util:capacity-needed (local.get $new-size)))
			(if
				(i32.lt_u (array.len (struct.get $Map $array (local.get $map))) (local.get $new-capacity))
				(then
					(call $!Map.adjust-capacity (local.get $map) (local.get $new-capacity))
					;; if adjusting the array, local index pointer needs to be reset
					(local.set $index (drop (call $Map.find (local.get $map) (local.get $ant))))
				)
			)
			;; set this after adjusting, as it was reset in the adjustment
			(struct.set $Map $size (local.get $map) (local.get $new-size))
		)
	)
	(array.set $MapArray
		(struct.get $Map $array (local.get $map))
		(local.get $index)
		(struct.new $Case
			(local.get $ant)
			(local.get $con)
		)
	)
)



(func $Map.delete (export "Map#delete") (param $map (ref $Map)) (param $ant (ref $Value)) (result (ref null $Value))
	;; index of the found case in the internal array.
	(local $index i32)
	;; found case at the specified index.
	(local $case (ref null $Case))

	(local.set $index (local.set $case (call $Map.find (local.get $map) (local.get $ant))))

	(if
		(i32.or
			(ref.is_null (local.get $case))
			(ref.eq (local.get $case) (global.get $Case.TOMBSTONE))
		)
		(then (return (ref.null $Value)))
	)

	;; replace the case with a tombstone
	(array.set $MapArray
		(struct.get $Map $array (local.get $map))
		(local.get $index)
		(global.get $Case.TOMBSTONE)
	)
	;; resize and capacity adjustment do not occur here. only on insertion.

	(struct.get $Case $con (local.get $case))
)



(func $Map.copy-from-map (export "Dict#copyFromMap") (param $dest (ref $Map)) (param $src (ref $Map))
	(local $dest-internal (ref $MapArray))
	(local $src-internal  (ref $MapArray))

	(local.set $dest-internal (struct.get $Map $array (local.get $dest)))
	(local.set $src-internal  (struct.get $Map $array (local.get $src)))

	(call $!Map.adjust-capacity (local.get $dest) (array.len (local.get $src-internal)))
	(array.copy $MapArray $MapArray
		(local.get $dest-internal)
		(i32.const 0)
		(local.get $src-internal)
		(i32.const 0)
		(array.len (local.get $src-internal))
	)
)



(func $Map.fill-set-from-tuple (export "Map#fillSetFromTuple") (param $dest (ref $Map)) (param $src (ref $Tuple))
	(local $i    i32)
	(local $item (ref $Value))

	(block $exit
		(local.set $i (i32.const 0))
		(loop $repeat
			(br_if $exit (i32.ge_u (local.get $i) (array.len (local.get $src))))
			(local.set $item (array.get $Tuple (local.get $src) (local.get $i)))
			(call $Map.set (local.get $dest) (local.get $item) (global.get $Value.NULL))
			(local.set $i (i32.add (local.get $i) (i32.const 1)))
			(br $repeat)
		)
	)
)
(func $Map.fill-set-from-list (export "Map#fillSetFromList") (param $dest (ref $Map)) (param $src (ref $List))
	(local $src-internal (ref $ListArray))
	(local $i            i32)
	(local $item         (ref null $Value))

	(local.set $src-internal (struct.get $List $array (local.get $src)))

	(block $exit
		(local.set $i (i32.const 0))
		(loop $repeat
			(br_if $exit (i32.ge_u (local.get $i) (array.len (local.get $src-internal))))
			(local.set $item (array.get $ListArray (local.get $src-internal) (local.get $i)))
			(if
				(i32.eqz (ref.is_null (local.get $item)))
				(then (call $Map.set (local.get $dest) (ref.as_non_null (local.get $item)) (global.get $Value.NULL)))
			)
			(local.set $i (i32.add (local.get $i) (i32.const 1)))
			(br $repeat)
		)
	)
)



(func $Map.fill-from-tuple (export "Map#fillFromTuple") (param $dest (ref $Map)) (param $src (ref $Tuple))
	(local $i    i32)
	(local $item (ref $Value))

	(block $exit
		(local.set $i (i32.const 0))
		(loop $repeat
			(br_if $exit (i32.ge_u (local.get $i) (array.len (local.get $src))))
			(local.set $item (array.get $Tuple (local.get $src) (local.get $i)))
			(call $Map.set (local.get $dest) (call $Case.from-tuple
				(call $Value.as-tuple (local.get $item))
			))
			(local.set $i (i32.add (local.get $i) (i32.const 1)))
			(br $repeat)
		)
	)
)
(func $Map.fill-from-list (export "Map#fillFromList") (param $dest (ref $Map)) (param $src (ref $List))
	(local $src-internal (ref $ListArray))
	(local $i            i32)
	(local $item         (ref null $Value))

	(local.set $src-internal (struct.get $List $array (local.get $src)))

	(block $exit
		(local.set $i (i32.const 0))
		(loop $repeat
			(br_if $exit (i32.ge_u (local.get $i) (array.len (local.get $src-internal))))
			(local.set $item (array.get $ListArray (local.get $src-internal) (local.get $i)))
			(if
				(i32.eqz (ref.is_null (local.get $item)))
				(then (call $Map.set (local.get $dest) (call $Case.from-tuple
					(call $Value.as-tuple (ref.as_non_null (local.get $item)))
				)))
			)
			(local.set $i (i32.add (local.get $i) (i32.const 1)))
			(br $repeat)
		)
	)
)
(func $Map.fill-from-set (export "Map#fillFromSet") (param $dest (ref $Map)) (param $src (ref $Map))
	(local $src-internal (ref $MapArray))
	(local $i            i32)
	(local $item         (ref null $Case))

	(local.set $src-internal (struct.get $Map $array (local.get $src)))

	(block $exit
		(local.set $i (i32.const 0))
		(loop $repeat
			(br_if $exit (i32.ge_u (local.get $i) (array.len (local.get $src-internal))))
			(local.set $item (array.get $MapArray (local.get $src-internal) (local.get $i)))
			(if
				(i32.eqz (ref.is_null (local.get $item)))
				(then (call $Map.set (local.get $dest) (call $Case.from-tuple
					(call $Value.as-tuple (struct.get $Case $ant (local.get $item)))
				)))
			)
			(local.set $i (i32.add (local.get $i) (i32.const 1)))
			(br $repeat)
		)
	)
)
