(func $Closure.call (export "Closure#call")
	(param $closure (ref $Closure))
	(param $args    (ref null $Tuple))
	(result (ref null $Value) (ref null $Exception))

	(call_ref $Signature
		(struct.get $Closure $upvalues (local.get $closure))
		(local.get $args)
		(struct.get $Closure $func (local.get $closure))
	)
)
