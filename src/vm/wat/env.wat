;; A global stack of variables.
(global $!ENV (mut (ref $List))
	(struct.new $List
		(i32.const 0)
		(array.new_default $ListArray (i32.const 8))
	)
)



(func $ENV:push (export "ENV::push") (param $value (ref $Value))
	(return_call $List.set
		(global.get $!ENV)
		(struct.get $List $size (global.get $!ENV))
		(local.get $value)
	)
)



(func $ENV:pop (export "ENV::pop") (result (ref $Value))
	(return_call $List.delete
		(global.get $!ENV)
		(i32.sub (struct.get $List $size (global.get $!ENV)) (i32.const 1))
	)
)



(func $ENV:peek (export "ENV::peek") (result (ref null $Value))
	(local $index i32)
	(local.set $index (struct.get $List $size (global.get $!ENV)))
	(if (result (ref null $Value))
		(i32.eqz (local.get $index))
		(then (ref.null $Value))
		(else (array.get $ListArray (struct.get $List $array (global.get $!ENV)) (local.get $index)))
	)
)



(func $ENV:get (export "ENV::get") (param $index i32) (result (ref $Value))
	(return_call $List.get (global.get $!ENV) (local.get $index))
)



(func $ENV:set (export "ENV::set") (param $index i32) (param $value (ref $Value))
	(if
		(i32.ge_u (local.get $index) (struct.get $List $size (global.get $!ENV)))
		(then (unreachable))
	)
	(return_call $List.set (global.get $!ENV) (local.get $index) (local.get $value))
)
