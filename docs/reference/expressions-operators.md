# Expressions and Operators
This chapter describes operator syntax, semantics, and precedence in expressions and types.



## Value Operators


### Summary Table
In the table below, the horizontal ellipsis character `…` represents an allowed syntax.

<table>
	<thead>
		<tr>
			<th>Precedence<br/><small>(1 is highest)</small></th>
			<th>Operator Name</th>
			<th>Arity &amp; Position</th>
			<th>Grouping</th>
			<th>Symbols</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<th rowspan="3">1</th>
			<td rowspan="3">Grouping</td>
			<td rowspan="3">unary wrap</td>
			<td rowspan="3">inner-to-outer</td>
			<td><code>( … )</code></td>
		</tr>
		<tr>
			<td><code>[ … ]</code></td>
		</tr>
		<tr>
			<td><code>{ … }</code></td>
		</tr>
		<tr>
			<th rowspan="8">2</th>
			<td>Property Access</td>
			<td rowspan="8">unary postfix</td>
			<td rowspan="8">left-to-right</td>
			<td><code>… . …</code></td>
		</tr>
		<tr>
			<td>Computed Property Access</td>
			<td><code>… .[ … ]</code></td>
		</tr>
		<tr>
			<td>Maybe Access</td>
			<td><code>… ?. …</code></td>
		</tr>
		<tr>
			<td>Computed Maybe Access</td>
			<td><code>… ?.[ … ]</code></td>
		</tr>
		<tr>
			<td>Maybe Unwrapper</td>
			<td><code>… ~?</code></td>
		</tr>
		<tr>
			<td>Result Access</td>
			<td><code>… !. …</code></td>
		</tr>
		<tr>
			<td>Computed Result Access</td>
			<td><code>… !.[ … ]</code></td>
		</tr>
		<tr>
			<td>Result Unwrapper</td>
			<td><code>… ~!</code></td>
		</tr>
		<tr>
			<th>3</th>
			<td>Function Calls</td>
			<td>unary postfix</td>
			<td>left-to-right</td>
			<td><code>… .( … )</code></td>
		</tr>
		<tr>
			<th rowspan="4">4</th>
			<td>Logical Negation</td>
			<td rowspan="4">unary prefix</td>
			<td rowspan="4">right-to-left</td>
			<td><code>! …</code></td>
		</tr>
		<tr>
			<td>Emptiness</td>
			<td><code>? …</code></td>
		</tr>
		<tr>
			<td>Mathematical Affirmation</td>
			<td><code>+ …</code></td>
		</tr>
		<tr>
			<td>Mathematical Negation</td>
			<td><code>- …</code></td>
		</tr>
		<tr>
			<th rowspan="4">5</th>
			<td rowspan="2">Type Cast</td>
			<td rowspan="4">binary infix</td>
			<td rowspan="4">left-to-right</td>
			<td><code>… as …</code></td>
		</tr>
		<tr>
			<td><code>… as? …</code></td>
		</tr>
		<tr>
			<td rowspan="2">Type Claim</td>
			<td><code>… as : … :</code></td>
		</tr>
		<tr>
			<td><code>… as! : … :</code></td>
		</tr>
		<tr>
			<th>6</th>
			<td>Exponentiation</td>
			<td>binary infix</td>
			<td>right-to-left</td>
			<td><code>… ^ …</code></td>
		</tr>
		<tr>
			<th rowspan="2">7</th>
			<td>Multiplication</td>
			<td rowspan="2">binary infix</td>
			<td rowspan="2">left-to-right</td>
			<td><code>… * …</code></td>
		</tr>
		<tr>
			<td>Division</td>
			<td><code>… / …</code></td>
		</tr>
		<tr>
			<th rowspan="2">8</th>
			<td>Addition</td>
			<td rowspan="2">binary infix</td>
			<td rowspan="2">left-to-right</td>
			<td><code>… + …</code></td>
		</tr>
		<tr>
			<td>Subtraction</td>
			<td><code>… - …</code></td>
		</tr>
		<tr>
			<th rowspan="8">9</th>
			<td>Less Than</td>
			<td rowspan="8">binary infix</td>
			<td rowspan="8">left-to-right</td>
			<td><code>… < …</code></td>
		</tr>
		<tr>
			<td>Greater Than</td>
			<td><code>… > …</code></td>
		</tr>
		<tr>
			<td>Less Than or Equal To</td>
			<td><code>… <= …</code></td>
		</tr>
		<tr>
			<td>Greater Than or Equal To</td>
			<td><code>… >= …</code></td>
		</tr>
		<tr>
			<td>Not Less Than</td>
			<td><code>… !< …</code></td>
		</tr>
		<tr>
			<td>Not Greater Than</td>
			<td><code>… !> …</code></td>
		</tr>
		<tr>
			<td rowspan="2">Instance-Of</td>
			<td><code>… is …</code></td>
		</tr>
		<tr>
			<td><code>… !is …</code></td>
		</tr>
		<tr>
			<th rowspan="4">10</th>
			<td>Identity</td>
			<td rowspan="4">binary infix</td>
			<td rowspan="4">left-to-right</td>
			<td><code>… === …</code></td>
		</tr>
		<tr>
			<td>Non-Identity</td>
			<td><code>… !== …</code></td>
		</tr>
		<tr>
			<td>Equality</td>
			<td><code>… == …</code></td>
		</tr>
		<tr>
			<td>Non-Equality</td>
			<td><code>… != …</code></td>
		</tr>
		<tr>
			<th rowspan="2">11</th>
			<td>Conjunction</td>
			<td rowspan="2">binary infix</td>
			<td rowspan="2">left-to-right</td>
			<td><code>… && …</code></td>
		</tr>
		<tr>
			<td>Alternative Denial</td>
			<td><code>… !& …</code></td>
		</tr>
		<tr>
			<th rowspan="2">12</th>
			<td>Disjunction</td>
			<td rowspan="2">binary infix</td>
			<td rowspan="2">left-to-right</td>
			<td><code>… || …</code></td>
		</tr>
		<tr>
			<td>Joint Denial</td>
			<td><code>… !| …</code></td>
		</tr>
		<tr>
			<th rowspan="3">13</th>
			<td>Conditional</td>
			<td>ternary infix</td>
			<td>n/a</td>
			<td><code>if … then … else …</code></td>
		</tr>
		<tr>
			<td>Switch</td>
			<td>n-ary infix</td>
			<td>n/a</td>
			<td><code>switch …</code> (<code>case</code> (<code>… |</code>)* <code>… -> …</code>)* <code>default …</code></td>
		</tr>
		<tr>
			<td>Lambdas</td>
			<td>n/a</td>
			<td>n/a</td>
			<td><code>\(…)… => …</code></td>
		</tr>
	</tbody>
</table>

The **Grouping** column indicates the direction of application of *grouping symbols*,
where none are present.
For example, exponentiation is grouped right-to-left, so the ambiguous expression
`a ^ b ^ c` is interpreted as `a ^ (b ^ c)`, and not as `(a ^ b) ^ c`.
Operations that have the same precedence, like multiplication and division,
are grouped together:
`a / b * c` is interpreted left-to-right as `(a / b) * c`.

Sometimes you might see the above notion expressed as the term “associativity”,
but in this documentation we use “grouping” instead to differentiate it from
the mathematical definition of “associativity”, which has a related meaning.
Some binary operations are truly **associative**, which means that any grouping interpretation,
whether left-to-right or right-to-left, would yield the same mathematical result.
Addition is an example of this. Whether we group *left-to-right* `(a + b) + c`
or *right-to-left* `a + (b + c)`, the output remains the same.
Operations that are associative are indicated as so in their respective sections below.


### Grouping
Read about Tuples, Records, Lists, Dicts, Sets, and Maps in the [Types](./types.md) chapter.

#### Block-Expressions
```
`{` Statement+ `}`
```
Block-expressions are blocks of statements that produce expressions.
A block-expression *is* an expression — its value has a type and can be passed around and operated on like any other expression.
```cpl
val blex: int = {
	print.("evaluates to 42");
	42;
};
blex == 42; %== true
```
Like all [blocks](./statements.md#blocks-and-scoping), a block-expression must contain at least one statement.
Furthermore, if the last statement in a block-expression is an [expression-statement](./statements.md#expression-statements),
then it has a special name: the **determinant** — as it determines the block-expression’s value.
In the example above, the determinant is `42;`.

If the last statement of a block-expression is not an expression-statement, then the expression has no value, and it has a void type.
```cpl
val blex: int = {
	print.("evaluates, but does not have a value");
	val value: int = 42;
}; %> TypeError
```
An expression with a void type is like a void function call. These types of expressions cannot be passed around or operated on.
(“Void” is not a real type in the type system; it’s just a marker given to expressions that execute but do not have a value.)

We run into a similar situation when block-expression *has* a determinant, but that determinant itself is void.
```cpl
val blex: int = {
	print.("evaluates, but does not have a value");
	val value: int = 42;
	print.(value); % <-- determinant
}; %> TypeError
```
Because the `print` is a void function, the block-expression has a void type, thus can’t be assigned to the variable.
(The only exception is when a void block-expression is returned from a void function.
See the [Functions](./functions.md) chapter for details.)

A block-expression might never finish execution!
```cpl
val mut count: int = 0;
val blex: int = {
	while count >= 0 do {
		set count += 1;
	};
	42; % <-- determinant
}; % no type error
```
In this example, static control flow analysis can reach the determinant and determine the block’s type, so the assignment is valid.
At runtime however, the [`while` loop](./statements.md#loops) runs indefinitely, so the variable never actually gets assigned.
While this program compiles successfully, it’ll crash when run.

Block-expressions may contain `break`, `skip`, `return`, and `panic` statements (depending on lexical context).
These are called **abrupt completions**, because they abruptly transfer control out of the block
without finishing the evaluation of it.
Specifically, `break` or `skip` statements will apply to the containing loop,
and `return`/`panic` statements will apply to the containing function.
```cpl
func f(mut i: int): str {
	while true do {
		set i += 1;
		val is_threeven: bool = mod.(i, 3) == 0 && {
			skip; % restarts the `while` loop, not this block-expression
		}; % no type error
		val is_divisble_by_7: bool = mod.(i, 7) == 0 && {
			return "exit"; % returns from the function, not this block-expression
		}; % no type error
	};
	return "done";
}
```
Because these statements are abrupt, the end of the block-expression is unreachable via control flow analysis;
therefore the block-expression is of type `nothing`, the bottom type (a subtype of every type).
That’s why these block-expressions are assignable to `bool` variables, and we don’t get type errors as we did in the examples above.
The difference is that the compiler can determine that a *void* block-expression will finish evaluation but will not produce a value;
whereas it knows that block-expressions with abrupt statements will never even finish evaluation.

This table highlights some exceptional cases.

| Case                                                    | Block Type | Runtime Behavior            | Is Assignable             |
| ------------------------------------------------------- | ---------- | --------------------------- | ------------------------- |
| last statement is an expression-statement with type `T` | `T`        | completes execution         | yes, to type `T` or wider |
| last statement is a void expression-statement           | void       | completes execution         | no                        |
| last statement is not an expression-statement           | void       | completes execution         | no                        |
| contains an expression of type `nothing`                | `nothing`  | fails to complete execution | yes, to any type          |
| contains an abrupt statement                            | `nothing`  | fails to complete execution | yes, to any type          |
| contains an infinite loop or infinite recursive call    | `T`        | fails to complete execution | yes, to type `T` or wider |


### Property Access
```
<Tuple>  `.` whole-digits
<Record> `.` word
<Object> `.` `[` <Object> `]`

<Tuple>  `?.` whole-digits
<Record> `?.` word
<Object> `?.` `[` <Object> `]`

<Tuple>  `!.` whole-digits
<Record> `!.` word
<Object> `!.` `[` <Object> `]`
```
The **property accesss** syntax is a unary operator on an object.
The object it operates on is called the **binding object** and
the property it accesses is called the **bound property** (or index, field, member, etc.).
There are two flavors of the operator: literal access and computed access.

Literal access requires a literal (integer or word) and can be used to access a literal bound property.
Tuples take integer literal properties and records take word (key) properties.
For example: `tuple.3` and `record.prop`.

Computed access must be used when the bound property name is computed,
such as an operation of expressions, e.g., `map.[expr]`.
The expression in the brackets evaluates to an index, key, element, or antecedent
of the binding object and must be of the correct type.

When an optional entry is accessed, a new `Maybe` object is returned.
For example, given a record `record` of type `(a: bool, b?: int)`, with an optional property `b`,
the expression `record.b` will produce a `Some` containing the value at property `.b` if it exists,
but otherwise will produce a `None`. The type of `record.b` is `Maybe[int]`.

A new Maybe object is constructed each time the access is performed
since there’s no actual object stored on the value at runtime.
This is illustrated by “upcasting” a compound value to one with more optional entries.
```cpl
val record: (a: bool, b?: int) = (true, 42);
val record_with_float: (a: bol, b?: int, c?: float) = record;
val record_with_bool:  (a: bol, b?: int, c?: bool)  = record;

val maybe_float: float? = record_with_float.c;
val maybe_bool;  bool?  = record_with_bool.c;

if maybe_float is Some && maybe_bool is Some then {
	val f: float = maybe_float~?;
	val b: bool  = maybe_bool~?;
	% should we expect `f === b`? no.
};

assert maybe_float !== maybe_bool;
```

More information about property access when used on collections
can be found in the [Types](./types.md) chapter.

#### Maybe Access
The **maybe access** syntax is almost the same as property access, except that the operator always produces a `Maybe` object.
This operator is designed to work with [the `Maybe` algeraic sum type](./types.md#maybes).

If the binding object is a `Maybe`, then the maybe access operator produces another `Maybe`.
For example, `None[T]().property` is a type error, but `None[T]()?.property` will simply produce a new `None[U]`
(and not the same `None[T]` reference object).
Likewise, `Some[T](obj)?.property` unwraps the value `obj`, accesses `.property` on it, and returns the accessed value in a new `Some`.
This facet makes maybe access safe to use when chained.

When the maybe access operator is chained, it should be chained down the line,
e.g., `x?.y?.z` is equivalent to `(x?.y)?.z`.
However, `x?.y.z` (which can be thought of as `(x?.y).z`) is not the same,
and will result in a type-error if `z` is not a property of `Maybe`.

**Type-Checking Note:**

For dynamic types (e.g., lists and dicts),
both normal and maybe access operators are allowed.
The normal access operator treats all entries as required (does not wrap the declared type in `Maybe`), and
the maybe access operator treats all entries as optional (wraps the property type in `Maybe`).
```cpl
claim dict: [:float];
dict.[@prop];  %: float
dict?.[@prop]; %: Maybe[float]
```

#### Maybe Unwrapper
The **maybe unwrapping** operator `~?`, if the operand is a `Maybe[T]` type, ‘unwraps’ the value of the Maybe, returning type `T`.
Additionally, if the value is actually a `None` at runtime, the `~?` operator panics.
```cpl
claim rec_maybe: Maybe[(item: int)];

val rec: (item: int) = rec_maybe;   %> TypeError
val rec: (item: int) = rec_maybe~?; % no TypeError, but unsafe!
if rec_maybe is Some then {
	val rec: (item: int) = rec_maybe~?; % no TypeError, and safe
};

rec_maybe.item;   %> TypeErrorNoEntry
rec_maybe?.item;  % maybe access: returns type `Maybe[int]`
rec_maybe~?.item; % unwraps `rec_maybe` to `(item: int)`; returns type `int`; but panics at runtime if `rec_maybe` is a `None`
```

#### Result Access
The **result access** syntax is almost the same as property access, except that the operator always produces a `Result` object.
This operator is designed to work with [the `Result` algeraic sum type](./types.md#results).

If the binding object is a `Result`, then the result access operator produces another `Result`.
For example, `Fail[T]().property` is a type error, but `Fail[T]()!.property` will simply produce a new `Fail[U]`
(and not the same `Fail[T]` reference object).
Likewise, `Ok[T](obj)!.property` unwraps the value `obj`, accesses `.property` on it, and returns the accessed value in a new `Ok`.
This facet makes maybe access safe to use when chained.

When the result access operator is chained, it should be chained down the line,
e.g., `x!.y!.z` is equivalent to `(x!.y)!.z`.
However, `x!.y.z` (which can be thought of as `(x!.y).z`) is not the same,
and will result in a type-error if `z` is not a property of `Result`.

#### Result Unwrapper
The **result unwrapping** operator `~!`, if the operand is a `Result[T]` type, ‘unwraps’ the value of the Result, returning type `T`.
Additionally, if the value is actually a `Fail` at runtime, the `~!` operator panics with that `Fail`’s reason.
```cpl
claim rec_result: Result[(item: int)];

val rec: (item: int) = rec_result;   %> TypeError
val rec: (item: int) = rec_result~!; % no TypeError, but unsafe!
if rec_result is Ok then {
	val rec: (item: int) = rec_result~!; % no TypeError, and safe
};

rec_result.item;   %> TypeErrorNoEntry
rec_result!.item;  % result access: returns type `Result[int]`
rec_result~!.item; % unwraps `rec_result` to `(item: int)`; returns type `int`; but panics at runtime if `rec_result` is a `Fail`
```


### Function Calls
See the [Functions](./functions.md) chapter.


### Logical Negation, Emptiness
```
`!` <anything>
`?` <anything>
```
The **logical negation** operator, `!`, returns the opposite boolean value of the operand’s “logical value”.

A value’s “logical value” is the boolean value that most closely corresponds to that value.
A value is said to be “falsy” if its “logical value” is `false`. Otherwise the value is said to be “truthy”.

The operator `!` logically negates the “logical value” of the operand.
If the value is “falsy”, `true` is produced; otherwise `false` is produced.

The **emptiness operator**, `?`, determines whether a value is considered “empty”.
A value is “empty” if it’s “falsy”, if it’s a zero numeric value (`0`, `0.0`, or `-0.0`),
or if it’s an empty string or empty collection (such as an array or set).

| “Falsy” Values | “Empty” Values   | “Truthy” Values  |
| -------------- | ---------------- | ---------------- |
| `null`         | `null`           |                  |
| `false`        | `false`          | `true`           |
|                |                  | all symbols      |
|                | `0`              | all integers     |
|                | `+0`             | all naturals     |
|                | `0.0`, `-0.0`    | all floats       |
|                | `""`             | all strings      |
|                | `()`, `[]`, `{}` | all collections  |
|                |                  | all `Exception`s |
|                | all `None`s      | all `Some`s      |
|                |                  | all `Result`s    |
|                |                  | any other value  |


### Mathematical Affirmation, Mathematical Negation
```
`+` <Number>
`-` <Number>
```
The **mathematical affirmation** operator, `+`, and
the **mathematical negation** operator, `-`,
are valid only on number types.
The affirmation is a no-op (the number itself is produced),
and the negation computes the additive inverse, or “negation”, of the number.
Any integer base can be used.

These operators can be chained, and when done so, are grouped right-to-left.
For example, `-+-8` is equivalent to `-(+(-8))`.

```
val int_p = 512;
val int_n = -\x200;

+int_p; %== 512
+int_n; %== -512

-int_p; %== -512
-int_n; %== 512
```

Recognize that number tokens can begin with **U+002B PLUS SIGN** or **U+002D HYPHEN-MINUS**,
even if they’re prefixed with a radix.
For example, `-\x200` is lexed as a single token, and not two tokens `-` and `\x200`,
even though its value is equivalent to the result of the operation `-(\x200)`.
The same is true for `+\x200`, but instead this is lexed as a natural number literal,
which is a completely different type than the result of applying `+` to `\x200`.
For that, we’d need to insert either parentheses or whitespace (`+(\x200)` or `+ \x200`).
This is important to mention because it could also affect how we write
[additive expressions](#parsing-additive-expressions).


### Type Cast/Claim
```
<anything> `as`  <Class>
<anything> `as?` <Class>
<anything> `as`  `:` <Type> `:`
<anything> `as!` `:` <Type> `:`
```
The expression `expr as Klass` explicitly **casts** the `expr` into a `Klass`.
This means that at compile time, `expr` is treated as type `Klass` within its containing expression,
and the object to which `expr` evaluates is dynamically converted to a `Klass` instance at runtime.
`Klass` must be a type narrower than (or equal to) the original type of `expr`,
and the runtime object can only be converted if it is an instance of `Klass` (or is structurally compatible).
If the runtime conversion is not possible, than a panic occurs.

`expr as? Klass` always returns a `Maybe[Klass]` object and never panics.
If `expr` is a `Klass` instance (or structural equivalent), a `Some[Klass]` is returned; otherwise it returns a `None[Klass]`.

The expression `expr as :T:` tells the type system to treat `expr` as type `T`,
even though it might have been computed as a different type.
This is called a **type claim**, because we’re *claiming* that `expr` is of type `T`.
(We say “claim” instead of “assert”, because no runtime error occurs.)
This is simply a static type declaration; it has no effect at runtime.

Normally, the compiler will compute the type of an expression, but sometimes the compiler gets it wrong,
or we as programmers know more than the compiler does, based on conditions or circumstances of our code.
We can use a claim to tell the compiler, “I know what I’m doing and the type should be *that*.”

Type claims can widen, narrow, or shift the type of an expression.
```cpl
val mut item: (str, int | str) = ("apples", 42);
val ingredient: anything   = item.0 as :anything:;   % widening
val quantity:   int        = item.1 as :int:;        % narrowing
val in_stock:   int | bool = item.1 as :int | bool:; % shifting
```

Unless either type is `nothing` (the Bottom Type), a compiler error is raised
when the operand’s computed type is disjoint with the claimed type.
```cpl
42 as :str:; %> TypeError
```
To bypass the TypeError, you can **force** the type claim with the `as!` operator.
You should only use this if you *really* know what you’re doing.
```cpl
42 as! :str:; % no error
```

#### Cast vs Claim
A runtime cast (`expr as Klass`) will always check whether `Klass` is a class, and whether `expr` is actually an instance of it at runtime;
if it’s not a true instance or structurally compatible with the class, then the program panics. This operator is preferred in such circumstances.
```cpl
val animal: Animal = Cat();
val cat: Cat = animal as Cat; % cast is allowed (`Cat` can be converted to `Cat`)
cat.meow();                   % calls `meow` on the `Cat` instance

val dog: Dog = animal as Dog; % panic: `Cat` cannot be converted to `Dog`
dog.woof();                   % unreachable
```
The `as?` cast can be useful in tandem with maybe access.
```cpl
val cat_m: Maybe[Cat] = animal as? Cat; %== Some[Cat]
cat_m?.meow();                          % calls `meow`

val dog_m: Maybe[Dog] = animal as? Dog; %== None
dog_m?.woof();                          %== None
```

A compile-time claim (`expr as :Klass:`) *claims* to the type-checker that `expr` is already of type `Klass`,
but no double-check is performed at runtime. The program will proceed as usual, assuming `expr` is assignable to type `Klass`.
That means that if it’s *not* such an instance, a panic could occur down the line,
for example, when attempting to access a nonexistent method.
```cpl
val animal: Animal = Cat();
val cat: Cat = animal as :Cat:; % claim is allowed (`Animal` and `Cat` overlap)
cat.meow();                     % calls `meow` on the `Cat` instance

val dog: Dog = animal as :Dog:; % claim is allowed (`Animal` and `Dog` overlap)
dog.woof();                     % panic: method `woof` not found on `Cat` instance
```
If we had written `animal as Dog` (a cast) instead of `animal as :Dog:` (a claim),
a panic would occur early, before `dog.woof()` is reached.

There are benefits that type claims have over type casts, however.
- We can narrow types that would otherwise be too wide.
- We can use type operator syntax like intersections and unions.
- We can supply generic arguments to classes, interfaces, and type functions.
- We can reference non-class types and type aliases by name.

A note of caution: **Type claims should never be used to “hack” the compiler**.
Using type claims to “just get your code to compile” is never recommended,
because it won’t prevent runtime errors and it will most likely cause more problems down the road.
But there are cases in which human reasoning about type safety outsmarts the compiler,
so in those cases we may use type claims to write good code.


### Exponentiation
```
<Number> `^` <Number>
```
The **exponentiation** operator is valid only on number types.
It produces the result of raising the left-hand operand to the power of the right-hand operand.
Whole-number radices can be mixed, but numeric types cannot.

```
3 ^ 2;    %== 9
2 ^ \b11; %== 8
```

Expressions involving exponentiation can be imprecise.
For example, the mathematical value of *3<sup>-2</sup>* is one-ninth, approximately 0.111111,
which is not an integer. Since integers are truncated, `3 ^ -2` will produce `0`.

Exponentiation is *grouped right-to-left*.
This means that where grouping is ambiguous, the expression is evaluated from right to left.
For example, `a ^ b ^ c` is equivalent to `a ^ (b ^ c)` and not `(a ^ b) ^ c`.
This is consistent with mathematical notation,
where *a<sup>b<sup>c</sup></sup>* is interpreted as *a<sup>(b<sup>c</sup>)</sup>*.

#### Exponentiation: Order of Operations
In mathematics, exponents are applied before negation (which is multiplication).
However, in Counterpoint, [mathematical negation](#mathematical-affirmation-mathematical-negation)
is a unary operator, which is stronger than any binary operator.
**Mathematical negation is not considered multiplication**,
even if it indeed produces the same mathematical result of multiplying by -1.
Therefore, we can end up with confusing syntax such as this:
```
-3 ^ 2
```
While *mathematically*, *&minus;3<sup>2</sup>* is equivalent to *&minus;1&middot;3<sup>2</sup>*,
producing *&minus;9*, the Counterpoint expression `-3 ^ 2`, is *not equivalent*.
Mathematical negation is stronger than exponentiation, so Counterpoint will compute `-3`
first as a unary operation (or, in this case, as a single token),
and then raise that value to the power of `2`, producing `9`.
Writing such an ambiguous syntax could cause developers to scratch their heads
wondering why `-3 ^ 2` is `9`.

As a recommendation,
though expressions like `-3 ^ 2` are well-formed and will produce a numerical result,
it’s best practice to place parentheses where they’ll reduce ambiguity and improve readability.
So if raising `-3` to the power of `2` is intended, the expression is best written
```
(-3) ^ 2
```
On the other hand, if the intention is actually to raise `3` to the power of `2` first,
and then negate, the expression should be written `-(3 ^ 2)` or `-1 * 3 ^ 2`.


### Multiplicative
```
<Number> `*` <Number>
<Number> `/` <Number>
```
The **multiplication** operator, `*`, and
the **division** operator, `/`,
are valid only on number types.
They produce the respective mathematical product and quotient of the operands.
Whole-number radices can be mixed, but numeric types cannot.

Multiplication is **associative**, which means the following expressions produce the same result,
for any numbers `‹a›`, `‹b›`, and `‹c›`:
```
‹a› * ‹b› * ‹c›
(‹a› * ‹b›) * ‹c›
‹a› * (‹b› * ‹c›)
```

Multiplication and division perform the standard arithmetic operations,
keeping in mind that the result of division `/` on integers or naturals is truncated,
and division by `0` will result in an error.
```cpl
+\o12 / +\q11; % produces `+2`
3 / 2;         % produces `1`, since 1.5 gets truncated
4 / 0;         % runtime error
```


### Additive
```
<Number> `+` <Number>
<Number> `-` <Number>
```
The **addition** operator, `+`, and
the **subtraction** operator, `-`,
are valid only on number types.
They produce the respective mathematical sum and difference of the operands.
Whole-number radices can be mixed, but numeric types cannot.

Addition is **associative**, which means the following expressions produce the same result,
for any numbers `‹a›`, `‹b›`, and `‹c›`:
```
‹a› + ‹b› + ‹c›
(‹a› + ‹b›) + ‹c›
‹a› + (‹b› + ‹c›)
```

Addition and subtraction perform the standard arithmetic operations,
keeping in mind that integer overflow is possible
when going beyond the maximum/minimum integer values.
Subtraction of naturals bounds to zero.
```cpl
+\o12 - +\q11; % produces `+5`
+5 - +10;      % produces `+0`, since -5 gets bound from below
```

#### Parsing Additive Expressions
[Previously in this chapter](#mathematical-affirmation-mathematical-negation)
we saw that number tokens can begin with **U+002B PLUS SIGN** or **U+002D HYPHEN-MINUS**.
Since those characters are the same as the additive operator symbols,
this could affect how additive expressions are parsed.

```
3+1
```
In the code above, our intention was to write the sum of `3` and `1`.
The lexer will however produce two number tokens: `3` and `+1`,
since it thinks `+1` is a single token.
This will lead the parser to fail, since a number token cannot follow another number token
in the formal grammar.

To fix the error, we can use whitespace indicate token boundaries.
```
3 + 1
```
Now the lexer produces three tokens: a number `3`, a punctuator `+`, and a number `1`.
The parser receives these tokens and produces the correct expression.
(Note that the code `3+ 1` would be sufficient, but perhaps not as readable.)


### Comparative
```
<Number> `<`  <Number>
<Number> `>`  <Number>
<Number> `<=` <Number>
<Number> `>=` <Number>
<Number> `!<` <Number>
<Number> `!>` <Number>
```
The numerical comparative operators,

- **less than** `<`
- **greater than** `>`
- **less than or equal to** `<=`
- **greater than or equal to** `>=`
- **not less than** `!<`
- **not greater than** `!>`

compare number types in the usual sense. The result is a boolean value.
Whole-number radices as well as different numeric types can be mixed.

In numerical uses, `!<` is equivalent to `>=`, and `!>` is equivalent to `<=`.
In general, however, this might not hold for future operator overloads.
For instance, if the relational operators were overloaded to mean “subset” for sets,
then `a !< b` (“`a` is not a strict subset of `b`”) does not necessarily mean
that `a >= b` (“`a` is a superset of ”).

When comparing mixed types in the numeric comparison operations,
values are “promoted” to the type that encompasses the greater number of values.
Specifically, when mixing `int` and `nat`, the `int` is converted to `nat`,
and when mixing `int` and `float` or `nat` and `float`, the non-float value is converted to `float`.
The order of promotion precedence:
```
int --> nat --> float
```
Conversions are made only for determining mathematical inequality; the value of the operand does not change.
Note that conversions may be lossy; see [Numeric Conversions](./built-ins.md#numeric-conversions) for details.


### Instance-Of
```
<anything> `is`  <Class>
<anything> `!is` <Class>
```
The expression `expr is Klass` tests whether `expr` is an instance of `Klass`, and returns a boolean.
The operator `!is` negates the outcome.
These operators can be used for reference types and value types alike.

“Instance of” means the value was constructed directly by a constructor of `Klass` or one of its descendants.
This makes instance-of a **nominal** operator —
a value is not an instance of a class just because it is structurally assignable to it.

For primitive types (`int`, `str`, etc.), the class name must be used as the right-hand operand
in order to test instance membership (`Integer`, `String`, etc…
see the spec’s [Core Library chapter](../spec/core-library.md)).
It is a syntax error to use a type expression as an operand.

```cpl
42     is Symbol;  %== false
@hello is Symbol;  %== true
42     is Integer; %== true
@hello is Integer; %== false

x !is Null;    % sugar for `!(x is Null)`
x !is Boolean; % sugar for `!(x is Boolean)`
x !is Integer; % sugar for `!(x is Integer)`

x is Null; % faster to test `x === null`
```


### Equality
```
<anything> `===`  <anything>
<anything> `!==`  <anything>
<anything> `==`   <anything>
<anything> `!=`   <anything>
```
These operators compare two values.
Any type of operands are valid. The result is a boolean value.
Integer bases as well as integers and floats can be mixed.

The **identity** operator `===` determines whether two operands are exactly “the same”.
This means different things for value types and reference types.
For primitive types, which are value types, the operator produces `true` when the two operands
are indistinguishable at run-time. Non-primitive value types are compared by their constituent parts.
For reference types, this operator produces `true` when both operands point to the same object in memory.
For some types, identity and equality might not necessarily return the same result:
objects that are considered equal might not be identical.

Per the [IEEE-754-2019] specification, the floating-point values `0.0` and `-0.0` do not have
the same bitwise representation; therefore the expression `0.0 === -0.0` evaluates to `false`.
Floating-point values and integer values are never identical, so the expression `42 === 42.0` is also `false`.

The **equality** operator `==` determines whether two operands are considered “equal” by some definition,
based on the type of the operands.
For `null`, boolean, symbol, and string values, equality is one in the same with identity.
For number values, equality is determined by mathematical quantity, thus `0.0 == -0.0` is `true`.
Mixed number types of the same quantity are equal, so `42 == 42.0` is also `true`.
Mixed-type values are converted to a common type using the “promotion” rules explained above.
Conversions are made only for determining mathematical equality; the value of the operand does not change.
Note that conversions may be lossy; see [Numeric Conversions](#numeric-conversions) for details.

The non-identity operator `!==` is simply the logical negation of `===`, and
the non-equality operator `!=` is simply the logical negation of `==`.

All four of these operators are **commutative**, meaning the order of operands does not change the resulting value.
```
‹a› === ‹b›; % same as `‹b› === ‹a›`
‹a› !== ‹b›; % same as `‹b› !== ‹a›`
‹a› ==  ‹b›; % same as `‹b› ==  ‹a›`
‹a› !=  ‹b›; % same as `‹b› !=  ‹a›`
```
Remember: Expressions are always evaluated from left to right, so side-effects could still be observed.

#### Equality by Composition
The equality operator `==` compares compound objects by their type and entries.
Two compound objects are equal if they have the same constructor and contain equal values.
For tuples and lists, entries are compared index by index; for records and dicts, key by key;
and for maps, antecedent–consequent pairs are compared recursively (as they may be objects themselves).
Sets are equal if they contain each others’ elements.

Counterpoint takes an “innocent until proven guilty” approach:
values that are indistinguishable are considered equal until determined otherwise.
For example, if two reference objects contain properties that point to each other,
the compiler will assume they’re equal until it can find a property that mismatches.
If it can’t, it’ll just return true instead of diving down an infinitely long rabbit hole.

Of course, the identity operator (`===`) *always* compares reference objects by reference,
but compound data values are still compared compositionally, and the same principle applies —
assume identical until determined otherwise.


### Conjunctive
```
<anything> `&&` <anything>
<anything> `!&` <anything>
```
The **logical conjunction** operator `&&` (”and”) produces the left-hand operand if it is “falsy”;
otherwise it produces the right-hand operand. The operands may be of any type.

The `&&` operator short-circuits, in that evaluation of the right-hand operand does not take place
if it does not need to. If the left-hand operand of an `&&` operation is “falsy”,
then that operand is produced and the right-hand operand is not evaluated.
Short-circuiting can speed up runtime computation if the “simpler” expression is on the left.

Logical conjunction is **associative**, which means the following expressions produce the same result,
for any values `‹a›`, `‹b›`, and `‹c›`:
```
‹a› && ‹b› && ‹c›
(‹a› && ‹b›) && ‹c›
‹a› && (‹b› && ‹c›)
```

The **logical alternative denial** operator `!&` (“nand”) is the logical negation of conjunction.
```
a !& b; % sugar for `!(a && b)`
```


### Disjunctive
```
<anything> `||` <anything>
<anything> `!|` <anything>
```
The **logical disjunction** operator `||` (“or”) produces the left-hand operand if it is “truthy”;
otherwise it produces the right-hand operand. The operands may be of any type.

The `||` operator short-circuits, in that evaluation of the right-hand operand does not take place
if it does not need to. If the left-hand operand of an `||` operation is “truthy”,
then that operand is produced and the right-hand operand is not evaluated.
Short-circuiting can speed up runtime computation if the “simpler” expression is on the left.

Logical disjunction is **associative**, which means the following expressions produce the same result,
for any values `‹a›`, `‹b›`, and `‹c›`:
```
‹a› || ‹b› || ‹c›
(‹a› || ‹b›) || ‹c›
‹a› || (‹b› || ‹c›)
```

The **logical joint denial** operator `!|` (“nor”) is the logical negation of disjunction.
```
a !| b; % sugar for `!(a || b)`
```


### Conditional
```
`if` <bool> `then` <anything> `else` <anything>
```
The conditional operator is a ternary operator that takes three operand expressions:
a condition, a consequent, and an alternative.
The condition must be a boolean expression, and the consequent and alternative may be of any type.
The consequent and alternative expressions are sometimes called “branches”:
the “then branch” and the “else branch” respectively.

The result of the conditional expression is either the consequent or the alterantive,
depending on the value of the condition.
If the condition is true, the consequent is produced, otherwise the alternative is produced.

Evaluation of a conditional expression is short-circuited: Only the produced branch is evaluated.
For example, if the condition evalutes to `false`, then only the alternative is evaluated and then produced;
the consequent does not even get evaluated.
This is meaningful when evaluation of an expression produces side-effects, such as a routine call.
Because one of the branches is not evaluated, its side-effects (if any) will not occur.


### Switch
```
`switch` <anything> ( `case` ( <anything> `|` )* <anything> `->` <anything> )* `default` <anything>
```
The switch expression takes an operand, compares it (via identity) to the other operands,
finds the first match, and produces the corresponding value. Once an operand is matched,
a result is produced and the other operands and values are skipped.

Switch expressions can have 0 or more cases, with each case having 1 or more **antecedents** and exactly 1 **consequent**.
Every switch expression must have a **default** value, which is produced if no antecedent matches the operand.
The cases, antecedents, consequents are evaluated in source order.
```cpl
switch operand
	case option1           -> result_a
	case option2 | option3 -> result_b
	case option4 | option5 -> result_c
default result_d;
```
This essentially desugars to a nested if–else chain, though it is more optimized.
```cpl
if operand === option1 then result_a else
if operand === option2 then result_b else
if operand === option3 then result_b else
if operand === option4 then result_c else
if operand === option5 then result_c else
result_d;
```

All values in a switch expression may be any expression, including other expressions with operators,
and they don't need to be the same type.
The result type of the switch expression is the union of the types of all the consequents and the type of the default value.


### Lambdas
```
\(‹parameters?›) ‹return-type› => { ‹statements› }
\(‹parameters?›) ‹return-type› => <anything>
```
Lambdas, a.k.a. anonymous functions, a.k.a. function expressions, are expressions that have function values.
Functions are covered in the [Functions](./functions.md) chapter.



## Type Operators


### Summary Table
In the table below, the horizontal ellipsis character `…` represents an allowed syntax.
<table>
	<thead>
		<tr>
			<th>Precedence<br/><small>(1 is highest)</small></th>
			<th>Operator Name</th>
			<th>Arity &amp; Position</th>
			<th>Grouping</th>
			<th>Symbols</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<th rowspan="3">1</th>
			<td rowspan="3">Grouping</td>
			<td rowspan="3">unary wrap</td>
			<td rowspan="3">inner-to-outer</td>
			<td><code>( … )</code></td>
		</tr>
		<tr>
			<td><code>[ … ]</code></td>
		</tr>
		<tr>
			<td><code>{ … }</code></td>
		</tr>
		<tr>
			<th>2</th>
			<td>Type Property Access</td>
			<td>unary postfix</td>
			<td>left-to-right</td>
			<td><code>… . …</code></td>
		</tr>
		<tr>
			<th>3</th>
			<td>Type Function Calls</td>
			<td>unary postfix</td>
			<td>left-to-right</td>
			<td><code>… .< … ></code></td>
		</tr>
		<tr>
			<th rowspan="2">4</th>
			<td>To-Maybe</td>
			<td rowspan="2">unary postfix</td>
			<td rowspan="2">left-to-right</td>
			<td><code>… ?</code></td>
		</tr>
		<tr>
			<td>To-Result</td>
			<td><code>… !</code></td>
		</tr>
		<tr>
			<th>5</th>
			<td>Mutable</td>
			<td>unary prefix</td>
			<td>right-to-left</td>
			<td><code>mut …</code></td>
		</tr>
		<tr>
			<th>6</th>
			<td>Intersection</td>
			<td>binary infix</td>
			<td>left-to-right</td>
			<td><code>… & …</code></td>
		</tr>
		<tr>
			<th>7</th>
			<td>Union</td>
			<td>binary infix</td>
			<td>left-to-right</td>
			<td><code>… | …</code></td>
		</tr>
	</tbody>
</table>


### Grouping
Read about Tuples, Records, Lists, Dicts, Sets, and Maps in the [Types](./types.md) chapter.


### Type Property Access
```
<Type> `.` whole-digits
<Type> `.` word
```
The **type property accesss** syntax for types is analogous to the property access syntax of values.
It accesses the index or key of a tuple or record type respectively.
```
type T = (bool, int, str);
type T1 = T.1;             %== int
type T3 = T.3;             %> TypeError

type R = (a: bool, b?: int, c: str);
type Ra = R.a;                       %== bool
type Rd = R.d;                       %> TypeError
```


### Type Function Calls
See the [Functions](./functions.md) chapter.


### To-Maybe
```
<Type> `?`
```
The **to-maybe** operator creates a new [Maybe type](./types.md#maybes) containing the operand.
```cpl
type T = int?; % equivalent to `type T = Maybe[int];`
```


### To-Result
```
<Type> `!`
```
The **to-result** operator creates a new [Result type](./types.md#results) containing the operand.
```cpl
type T = int!; % equivalent to `type T = Result[int];`
```
Note that the second generic argument of `Result` defaults to `Exception`.


### Mutable
```
`mut` <Type>
```
The `mut` type operator allows properties in a complex type to be reassigned.
It allows us to modify composite objects by adding, removing, and changing entries.
It will also allow us to reassign fields and call mutating methods on class instances.
```
val elements: mut str{} = {"water", "earth", "fire", "wind"};
elements.["wind"] = false;
elements.["air"]  = true;
elements; %== {"water", "earth", "fire", "air"}
```
If `elements` were just of type `str{}` (without `mut`),
then attempting to modify it would result in a [Mutability Error](./errors.md#mutability-errors-24xx).


### Intersection
```
<Type> `&` <Type>
```
The **intersection** operator creates a strict combination of the operands.
```
type T = (foo: bool) & (bar: int);
val v: T = (
	foo= false,
	bar= 42,
);
```

When accessing an *intersection* of record types, we can access the *union* of the properties of each type.
```
type Employee = (
	name:        str,
	id:          int,
	jobTitle:    str,
	hoursWorked: float,
);
type Volunteer = (
	name:        str,
	agency:      str,
	hoursWorked: float,
);
claim alice: Employee & Volunteer;
alice.name;        %: str
alice.id;          %: int
alice.jobTitle;    %: str
alice.hoursWorked; %: float
alice.agency;      %: str
```
Type `Employee & Volunteer` is *both* an employee *and* a volunteer,
so we’re guaranteed it will have the properties that are present in *either* type.

Overlapping properties in an intersection are themselves intersected.
```
type A = (
	key:    1 | 2 | 3,
	valueA: int,
);
type B = (
	key:    2 | 3 | 4,
	valueB: float,
);
claim data: A & B;
data.key;    %: 2 | 3 % gotten by `(1 | 2 | 3) & (2 | 3 | 4)`
data.valueA; %: int
data.valueB; %: float
```

This holds for tuple types as well, accounting for indices rather than keys.


### Union
```
<Type> `|` <Type>
```
The **union** operator creates a type that is either one operand, or the other, or some combination of both.
```
type T = bool | int;
val mut v: T = false;
set v = 42;
```

When accessing a *union* of record types, we can only access the *intersection* of the properties of each type.
```
type Employee = (
	name:        str,
	id:          int,
	jobTitle:    str,
	hoursWorked: float,
);
type Volunteer = (
	name:        str,
	agency:      str,
	hoursWorked: float,
);
claim bob: Employee | Volunteer;
bob.name;        %: str
bob.hoursWorked; %: float
bob.id;          %> TypeError
bob.jobTitle;    %> TypeError
bob.agency;      %> TypeError
```
Type `Employee | Volunteer` is *either* an employee *or* a volunteer,
so we’re only guaranteed it will have the properties that are present in *both* types.
With normal access, we can’t access properties that are in one type but not the other.

But with [maybe access](#maybe-access), we can access a property that exists on one type but not the other,
noting that the resulting type is unioned with `null`.
The maybe access operator will return the property value if it exists, else `null`.
```
bob?.id;       %: int | null
bob?.jobTitle; %: str | null
bob?.agency;   %: str | null
```

Overlapping properties in a union are themselves unioned.
```
type A = (
	key:    1 | 2 | 3,
	valueA: int,
);
type B = (
	key:    2 | 3 | 4,
	valueB: float,
);
claim data: A | B;
data.key; %: 1 | 2 | 3 | 4 % `(1 | 2 | 3) | (2 | 3 | 4)`
```

This holds for tuple types as well, accounting for indices rather than keys.
