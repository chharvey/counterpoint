import * as assert from 'node:assert';
import * as test from 'node:test';
import * as xjs from 'extrajs';
import {setupScript} from '../../utils.ts';



test.suite('AstNodeVisitorBuild#visit', () => {
	test.suite('Block', () => {
		test.test('hoists function declarations.', () => {
			assert.strictEqual(setupScript(`{
				val e: float = 2.718;
				e;
				f.();
				func f(): void { return; };
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(GLOBAL.DECL <Function> $0)
					(LOCAL.DECL <float> e)
					(LOCAL.SET e (FLOAT.CONST 2.718))
					(DROP (LOCAL.GET e))
					(DROP (CALL (GLOBAL.GET $0)))
					(GLOBAL.SET $0 (FUNC.NEW f {${xjs.String.dedent`
						"block-0":
							(RETURN (VOID) nil)
							(ENDPROGRAM)
					`}}))
					(ENDPROGRAM)
			`.trim());
		});
	});


	test.test('Goal builds each statement.', () => {
		assert.strictEqual(setupScript(`{
			val mut assignee_b?: int;
			val mut assignee_c:  int = 42;
			val     _:           int = assignee_c;
			val     assignee_d:  int = assignee_c;
			val mut assignee_e:  int = assignee_c;

			assignee_b;
			assignee_c;
			assignee_d;
			assignee_e;

			set assignee_e = 43;
			set assignee_e = 44;
			set assignee_e = -42;
		}`, {codegen: false}).builder.instructions.length, 16);
	});


	test.test('DeclarationType has no effect.', () => {
		assert.strictEqual(setupScript(`{
			type N = int | nat | float;
		}`, {codegen: false}).builder.print(), '"block-0":\n\t(ENDPROGRAM)');
	});


	test.test('DeclarationVariable pushes (LOCAL.DECL+LOCAL.SET)/(DROP) instruction depending on presence of child nodes.', () => {
		const {stmts, builder, visitors: {build: {node: VISITOR}}} = setupScript(`{
			% Foldable cases:
			val _:          int = 42;
			val assignee_a: int = 42;

			% Non-Foldable cases:
			val mut assignee_b?: int;
			val mut assignee_c:  int = 42;
			val     _:           int = assignee_c;
			val     assignee_d:  int = assignee_c;
			val mut assignee_e:  int = assignee_c;

			%% Syntactically impossible cases (for completion):
			val _?:          int;
			val assignee_f?: int;
			val mut _?:      int;
			val mut _:       int = 42;
			val mut _:       int = assignee_c;
			%%
		}`, {codegen: false});
		stmts.forEach((stmt) => VISITOR.visit(stmt));
		return assert.strictEqual(builder.print(), xjs.String.dedent`
			"block-0":
				(DROP (INT.CONST 42))
				(LOCAL.DECL <int> assignee_a)
				(LOCAL.SET assignee_a (INT.CONST 42))
				(LOCAL.DECL <Maybe> assignee_b)
				(LOCAL.SET assignee_b (MAYBE.NEW))
				(LOCAL.DECL <int> assignee_c)
				(LOCAL.SET assignee_c (INT.CONST 42))
				(DROP (LOCAL.GET assignee_c))
				(LOCAL.DECL <int> assignee_d)
				(LOCAL.SET assignee_d (LOCAL.GET assignee_c))
				(LOCAL.DECL <int> assignee_e)
				(LOCAL.SET assignee_e (LOCAL.GET assignee_c))
				(ENDPROGRAM)
		`.trim());
	});


	test.suite('DeclarationFunction', () => {
		test.test('function declared with blank identifier builds nothing.', () => {
			assert.strictEqual(setupScript(`{
				42;
				func _(foo: int): void {
					foo;
					return;
				}
				43;
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(DROP (INT.CONST 42))
					(DROP (INT.CONST 43))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('void function, no parameters.', () => {
			assert.strictEqual(setupScript(`{
				func f(): void {
					1 + 2 === 3;
					return;
				}
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(GLOBAL.DECL <Function> $0)
					(GLOBAL.SET $0 (FUNC.NEW f {${xjs.String.dedent`
						"block-0":
							(LOCAL.DECL <int> $0)
							(LOCAL.SET $0 (INT.ADD (INT.CONST 1) (INT.CONST 2)))
							(DROP (ID (LOCAL.GET $0) (INT.CONST 3)))
							(RETURN (VOID) nil)
							(ENDPROGRAM)
					`}}))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('direct return, no parameters.', () => {
			assert.strictEqual(setupScript(`{
				func f(): bool
					=> 1 + 2 === 3;
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(GLOBAL.DECL <Function> $0)
					(GLOBAL.SET $0 (FUNC.NEW f {${xjs.String.dedent`
						"block-0":
							(LOCAL.DECL <int> $0)
							(LOCAL.SET $0 (INT.ADD (INT.CONST 1) (INT.CONST 2)))
							(RETURN (ID (LOCAL.GET $0) (INT.CONST 3)) nil)
							(ENDPROGRAM)
					`}}))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('captures.', () => {
			assert.strictEqual(setupScript(`{
				val x: int = 42;
				val mut y: float = 4.2;
				func f() with (x, ref y): void {
					x + 10;
					set y = 5.2;
					return;
				}
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(GLOBAL.DECL <Function> $0)
					(LOCAL.DECL <int> x)
					(LOCAL.SET x (INT.CONST 42))
					(GLOBAL.DECL <float> y)
					(GLOBAL.SET y (FLOAT.CONST 4.2))
					(GLOBAL.SET $0 (FUNC.NEW f (CAPTURES x) {${xjs.String.dedent`
						"block-0":
							(DROP (INT.ADD (CAPT.GET x) (INT.CONST 10)))
							(GLOBAL.SET y (FLOAT.CONST 5.2))
							(RETURN (VOID) nil)
							(ENDPROGRAM)
					`}}))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('any ref-capture is always declared global.', () => {
			assert.strictEqual(setupScript(`{
				val mut x: int = 42;
				func f() with (x): bool {
					return x == 42;
				}
				func g() with (ref x): bool {
					set x = 43;
					return true;
				}
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(GLOBAL.DECL <Function> $0)
					(GLOBAL.DECL <Function> $1)
					(GLOBAL.DECL <int> x)
					(GLOBAL.SET x (INT.CONST 42))
					(GLOBAL.SET $0 (FUNC.NEW f (CAPTURES x) {${xjs.String.dedent`
						"block-0":
							(RETURN (EQ (CAPT.GET x) (INT.CONST 42)) nil)
							(ENDPROGRAM)
					`}}))
					(GLOBAL.SET $1 (FUNC.NEW g {${xjs.String.dedent`
						"block-0":
							(GLOBAL.SET x (INT.CONST 43))
							(RETURN (BOOL.CONST true) nil)
							(ENDPROGRAM)
					`}}))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('nested captures.', () => {
			assert.strictEqual(setupScript(`{
				val x: str = "hello";
				func outer() with (x): \\() => \\() => str {
					func middle() with (x): \\() => str {
						func inner() with (x): str {
							return x;
						}
						return \\(): str => inner.();
					}
					return \\(): \\() => str => middle.();
				}
				outer.();
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(GLOBAL.DECL <Function> $0)
					(LOCAL.DECL <str> x)
					(LOCAL.SET x (STR.CONST "hello"))
					(GLOBAL.SET $0 (FUNC.NEW outer (CAPTURES x) {${xjs.String.dedent`
						"block-0":
							(GLOBAL.DECL <Function> $0)
							(GLOBAL.SET $0 (FUNC.NEW middle (CAPTURES x) {${xjs.String.dedent`
								"block-0":
									(GLOBAL.DECL <Function> $0)
									(GLOBAL.SET $0 (FUNC.NEW inner (CAPTURES x) {${xjs.String.dedent`
										"block-0":
											(RETURN (CAPT.GET x) nil)
											(ENDPROGRAM)
									`}}))
									(RETURN (FUNC.NEW {${xjs.String.dedent`
										"block-0":
											(RETURN (CALL (GLOBAL.GET $0)) nil)
											(ENDPROGRAM)
									`}}) nil)
									(ENDPROGRAM)
							`}}))
							(RETURN (FUNC.NEW {${xjs.String.dedent`
								"block-0":
									(RETURN (CALL (GLOBAL.GET $0)) nil)
									(ENDPROGRAM)
							`}}) nil)
							(ENDPROGRAM)
					`}}))
					(DROP (CALL (GLOBAL.GET $0)))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('forward references within function bodies.', () => {
			assert.strictEqual(setupScript(`{
				func z(): void {
					x.();
					return;
				}
				val y: int = 42;
				func x() with (y): int => y + 1;
				z.();
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(GLOBAL.DECL <Function> $0)
					(GLOBAL.DECL <Function> $1)
					(GLOBAL.SET $0 (FUNC.NEW z {${xjs.String.dedent`
						"block-0":
							(DROP (CALL (GLOBAL.GET $1)))
							(RETURN (VOID) nil)
							(ENDPROGRAM)
					`}}))
					(LOCAL.DECL <int> y)
					(LOCAL.SET y (INT.CONST 42))
					(GLOBAL.SET $1 (FUNC.NEW x (CAPTURES y) {${xjs.String.dedent`
						"block-0":
							(RETURN (INT.ADD (CAPT.GET y) (INT.CONST 1)) nil)
							(ENDPROGRAM)
					`}}))
					(DROP (CALL (GLOBAL.GET $0)))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('parameters and return statement.', () => {
			assert.strictEqual(setupScript(`{
				func f(foo: int): void {
					foo;
					return;
					42;
				}
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(GLOBAL.DECL <Function> $0)
					(GLOBAL.SET $0 (FUNC.NEW f (PARAMETERS foo) {${xjs.String.dedent`
						"block-0":
							(DROP (PARAM.GET foo))
							(RETURN (VOID) nil)
							(DROP (INT.CONST 42))
							(ENDPROGRAM)
					`}}))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('writable parameters.', () => {
			assert.strictEqual(setupScript(`{
				func f(mut foo: int, mut bar: int?): void {
					set foo = foo + 1;
					set bar = Some.<int>(bar~? + 1);
					return;
				}
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(GLOBAL.DECL <Function> $0)
					(GLOBAL.SET $0 (FUNC.NEW f (PARAMETERS foo bar) {${xjs.String.dedent`
						"block-0":
							(PARAM.SET foo (INT.ADD (PARAM.GET foo) (INT.CONST 1)))
							(LOCAL.DECL <int> $0)
							(LOCAL.SET $0 (MAYBE.UNWRAP (PARAM.GET bar)))
							(LOCAL.DECL <int> $1)
							(LOCAL.SET $1 (INT.ADD (LOCAL.GET $0) (INT.CONST 1)))
							(PARAM.SET bar (MAYBE.NEW (LOCAL.GET $1)))
							(RETURN (VOID) nil)
							(ENDPROGRAM)
					`}}))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('named parameters.', () => {
			assert.strictEqual(setupScript(`{
				func f($foo: int, bravo= bar: int, mut $qux: int, delta= mut diz: int): void {
					return;
				}
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(GLOBAL.DECL <Function> $0)
					(GLOBAL.SET $0 (FUNC.NEW f (PARAMETERS foo bar qux diz) {${xjs.String.dedent`
						"block-0":
							(RETURN (VOID) nil)
							(ENDPROGRAM)
					`}}))
					(ENDPROGRAM)
			`.trim());
		});
		test.suite('optional parameters.', () => {
			test.test('with defaults.', () => {
				assert.strictEqual(setupScript(`{
					func add(a: int, b?: int = 1, $c?: int = 2, $d: int): int => a + b + c + d;
				}`, {codegen: false}).builder.print(), xjs.String.dedent`
					"block-0":
						(GLOBAL.DECL <Function> $0)
						(GLOBAL.SET $0 (FUNC.NEW add (PARAMETERS a b c d) {${xjs.String.dedent`
							"block-0":
								(GOTO.IF (PARAM.ABSENT b) "block-1" "block-2")
							"block-1":
								(PARAM.SET b (INT.CONST 1))
								(GOTO "block-2")
							"block-2":
								(GOTO.IF (PARAM.ABSENT c) "block-3" "block-4")
							"block-3":
								(PARAM.SET c (INT.CONST 2))
								(GOTO "block-4")
							"block-4":
								(LOCAL.DECL <int> $0)
								(LOCAL.SET $0 (INT.ADD (PARAM.GET a) (PARAM.GET b)))
								(LOCAL.DECL <int> $1)
								(LOCAL.SET $1 (INT.ADD (LOCAL.GET $0) (PARAM.GET c)))
								(RETURN (INT.ADD (LOCAL.GET $1) (PARAM.GET d)) nil)
								(ENDPROGRAM)
						`}}))
						(ENDPROGRAM)
				`.trim());
			});
			test.test('without defaults.', () => {
				assert.strictEqual(setupScript(`{
					func add(a: int, b?: int, $c?: int, $d: int): int => a + b~? + c~? + d;
				}`, {codegen: false}).builder.print(), xjs.String.dedent`
					"block-0":
						(GLOBAL.DECL <Function> $0)
						(GLOBAL.SET $0 (FUNC.NEW add (PARAMETERS a b c d) {${xjs.String.dedent`
							"block-0":
								(GOTO.IF (PARAM.ABSENT b) "block-1" "block-2")
							"block-1":
								(PARAM.SET b (MAYBE.NEW))
								(GOTO "block-3")
							"block-2":
								(PARAM.SET b (MAYBE.NEW (PARAM.GET b)))
								(GOTO "block-3")
							"block-3":
								(GOTO.IF (PARAM.ABSENT c) "block-4" "block-5")
							"block-4":
								(PARAM.SET c (MAYBE.NEW))
								(GOTO "block-6")
							"block-5":
								(PARAM.SET c (MAYBE.NEW (PARAM.GET c)))
								(GOTO "block-6")
							"block-6":
								(LOCAL.DECL <int> $0)
								(LOCAL.SET $0 (MAYBE.UNWRAP (PARAM.GET b)))
								(LOCAL.DECL <int> $1)
								(LOCAL.SET $1 (INT.ADD (PARAM.GET a) (LOCAL.GET $0)))
								(LOCAL.DECL <int> $2)
								(LOCAL.SET $2 (MAYBE.UNWRAP (PARAM.GET c)))
								(LOCAL.DECL <int> $3)
								(LOCAL.SET $3 (INT.ADD (LOCAL.GET $1) (LOCAL.GET $2)))
								(RETURN (INT.ADD (LOCAL.GET $3) (PARAM.GET d)) nil)
								(ENDPROGRAM)
						`}}))
						(ENDPROGRAM)
				`.trim());
			});
			test.test('writable.', () => {
				assert.strictEqual(setupScript(`{
					func add(
						mut a?: int = 1,
						mut b?: int,
						mut $c?: int = 2,
						mut $d?: int,
						echo=    mut e?: int = 3,
						foxtrot= mut f?: int,
					): void {
						set a = 4;
						set b = 5;
						set c = 6;
						set d = 7;
						set e = 8;
						set f = 9;
						delete b;
						delete d;
						delete f;
						return;
					}
				}`, {codegen: false}).builder.print(), xjs.String.dedent`
					"block-0":
						(GLOBAL.DECL <Function> $0)
						(GLOBAL.SET $0 (FUNC.NEW add (PARAMETERS a b c d e f) {${xjs.String.dedent`
							"block-0":
								(GOTO.IF (PARAM.ABSENT a) "block-1" "block-2")
							"block-1":
								(PARAM.SET a (INT.CONST 1))
								(GOTO "block-2")
							"block-2":
								(GOTO.IF (PARAM.ABSENT b) "block-3" "block-4")
							"block-3":
								(PARAM.SET b (MAYBE.NEW))
								(GOTO "block-5")
							"block-4":
								(PARAM.SET b (MAYBE.NEW (PARAM.GET b)))
								(GOTO "block-5")
							"block-5":
								(GOTO.IF (PARAM.ABSENT c) "block-6" "block-7")
							"block-6":
								(PARAM.SET c (INT.CONST 2))
								(GOTO "block-7")
							"block-7":
								(GOTO.IF (PARAM.ABSENT d) "block-8" "block-9")
							"block-8":
								(PARAM.SET d (MAYBE.NEW))
								(GOTO "block-10")
							"block-9":
								(PARAM.SET d (MAYBE.NEW (PARAM.GET d)))
								(GOTO "block-10")
							"block-10":
								(GOTO.IF (PARAM.ABSENT e) "block-11" "block-12")
							"block-11":
								(PARAM.SET e (INT.CONST 3))
								(GOTO "block-12")
							"block-12":
								(GOTO.IF (PARAM.ABSENT f) "block-13" "block-14")
							"block-13":
								(PARAM.SET f (MAYBE.NEW))
								(GOTO "block-15")
							"block-14":
								(PARAM.SET f (MAYBE.NEW (PARAM.GET f)))
								(GOTO "block-15")
							"block-15":
								(PARAM.SET a (INT.CONST 4))
								(PARAM.SET b (MAYBE.NEW (INT.CONST 5)))
								(PARAM.SET c (INT.CONST 6))
								(PARAM.SET d (MAYBE.NEW (INT.CONST 7)))
								(PARAM.SET e (INT.CONST 8))
								(PARAM.SET f (MAYBE.NEW (INT.CONST 9)))
								(PARAM.SET b (MAYBE.NEW))
								(PARAM.SET d (MAYBE.NEW))
								(PARAM.SET f (MAYBE.NEW))
								(RETURN (VOID) nil)
								(ENDPROGRAM)
						`}}))
						(ENDPROGRAM)
				`.trim());
			});
		});
		test.test('conditional return statements.', () => {
			assert.strictEqual(setupScript(`{
				func f(): float {
					if 42 < 43 then {
						44;
						return 1.1;
					} else {
						45;
						return 2.2;
					};
					46;
				}
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(GLOBAL.DECL <Function> $0)
					(GLOBAL.SET $0 (FUNC.NEW f {${xjs.String.dedent`
						"block-0":
							(GOTO.IF (LT (INT.CONST 42) (INT.CONST 43)) "block-1" "block-2")
						"block-1":
							(DROP (INT.CONST 44))
							(RETURN (FLOAT.CONST 1.1) nil)
							(GOTO "block-3")
						"block-2":
							(DROP (INT.CONST 45))
							(RETURN (FLOAT.CONST 2.2) nil)
							(GOTO "block-3")
						"block-3":
							(DROP (INT.CONST 46))
							(ENDPROGRAM)
					`}}))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('conditional panic statements.', () => {
			assert.strictEqual(setupScript(`{
				func f(): float {
					if 42 < 43 then {
						44;
						panic Exception.("hello");
					} else {
						45;
						panic Exception.("hello", Exception.("world"));
					};
					46;
				}
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(GLOBAL.DECL <Function> $0)
					(GLOBAL.SET $0 (FUNC.NEW f {${xjs.String.dedent`
						"block-0":
							(GOTO.IF (LT (INT.CONST 42) (INT.CONST 43)) "block-1" "block-2")
						"block-1":
							(DROP (INT.CONST 44))
							(RETURN nil (EXCP.NEW (STR.CONST "hello")))
							(GOTO "block-3")
						"block-2":
							(DROP (INT.CONST 45))
							(LOCAL.DECL <Exception> $0)
							(LOCAL.SET $0 (EXCP.NEW (STR.CONST "world")))
							(RETURN nil (EXCP.NEW (STR.CONST "hello") (LOCAL.GET $0)))
							(GOTO "block-3")
						"block-3":
							(DROP (INT.CONST 46))
							(ENDPROGRAM)
					`}}))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('recursion.', () => {
			assert.strictEqual(setupScript(`{
				func factorial(n: nat): nat {
					return if n === +0 then +1 else n * factorial.(n - +1);
				}
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(GLOBAL.DECL <Function> $0)
					(GLOBAL.SET $0 (FUNC.NEW factorial (PARAMETERS n) {${xjs.String.dedent`
						"block-0":
							(LOCAL.DECL <nat> $0)
							(GOTO.IF (ID (PARAM.GET n) (NAT.CONST +0)) "block-1" "block-2")
						"block-1":
							(LOCAL.SET $0 (NAT.CONST +1))
							(GOTO "block-3")
						"block-2":
							(LOCAL.DECL <nat> $1)
							(LOCAL.SET $1 (NAT.SUB (PARAM.GET n) (NAT.CONST +1)))
							(LOCAL.DECL <nat> $2)
							(LOCAL.SET $2 (CALL (GLOBAL.GET $0) (LOCAL.GET $1)))
							(LOCAL.SET $0 (NAT.MUL (PARAM.GET n) (LOCAL.GET $2)))
							(GOTO "block-3")
						"block-3":
							(RETURN (LOCAL.GET $0) nil)
							(ENDPROGRAM)
					`}}))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('multiple overloads.', () => {
			assert.strictEqual(setupScript(`{
				func inc(x: int): int => x + 1;
				func inc(x: float): float => x + 1.0;
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(GLOBAL.DECL <Function> $0)
					(GLOBAL.DECL <Function> $1)
					(GLOBAL.SET $0 (FUNC.NEW inc (PARAMETERS x) {${xjs.String.dedent`
						"block-0":
							(RETURN (INT.ADD (PARAM.GET x) (INT.CONST 1)) nil)
							(ENDPROGRAM)
					`}}))
					(GLOBAL.SET $1 (FUNC.NEW inc (PARAMETERS x) {${xjs.String.dedent`
						"block-0":
							(RETURN (FLOAT.ADD (PARAM.GET x) (FLOAT.CONST 1.0)) nil)
							(ENDPROGRAM)
					`}}))
					(ENDPROGRAM)
			`.trim());
		});
	});


	test.test('StatementExpression pushes OP.Drop instruction if expression exists.', () => {
		const {stmts, builder, visitors: {build: {node: VISITOR}}} = setupScript(`{
			val mut x: int = 42;
			x;
			42;
			;
		}`, {build: false});
		assert.strictEqual(builder.instructions.length, 0);
		VISITOR.visit(stmts[1]);
		assert.strictEqual(builder.instructions.length, 1);
		VISITOR.visit(stmts[2]);
		assert.strictEqual(builder.instructions.length, 2);
		VISITOR.visit(stmts[3]);
		assert.strictEqual(builder.instructions.length, 2);
		return assert.strictEqual(builder.print(), xjs.String.dedent`
			"block-0":
				(DROP (GLOBAL.GET x)) ;; global because \`stmts[0]\` has not been visited
				(DROP (INT.CONST 42))
		`.replaceAll(/\x20*;;.*\n/g, '\n').trim());
	});


	test.test('StatementClaim pushes OP.Drop.', () => {
		const {stmts, builder, visitors: {build: {node: VISITOR}}} = setupScript(`{%
			val mut x: int | float = 42;
			claim x: int;
		}`, {build: false});
		VISITOR.visit(stmts[1]);
		return assert.strictEqual(builder.print(), xjs.String.dedent`
			"block-0":
				(DROP (GLOBAL.GET x)) ;; global because \`stmts[0]\` has not been visited
		`.replaceAll(/\x20*;;.*\n/g, '\n').trim());
	});


	test.suite('StatementReassignment', () => {
		test.test('for variables: pushes (LOCAL.SET) with a value.', () => {
			const {stmts, builder, visitors: {build: {node: VISITOR}}} = setupScript(`{
				val mut x: int = 42;
				set x = 43;
				set x = 44;
				set x = -42;
			}`, {build: false});
			stmts.slice(1).forEach((stmt) => VISITOR.visit(stmt));
			return assert.strictEqual(builder.print(), xjs.String.dedent`
				"block-0":
					(GLOBAL.SET x (INT.CONST 43)) ;; global because \`stmts[0]\` has not been visited
					(GLOBAL.SET x (INT.CONST 44))
					(GLOBAL.SET x (INT.CONST -42))
			`.replaceAll(/\x20*;;.*\n/g, '\n').trim());
		});
		test.test('for optional variables: wraps value in (MAYBE.NEW).', () => {
			const {stmts, builder, visitors: {build: {node: VISITOR}}} = setupScript(`{
				val mut x?: int;
				set x = 42;
			}`, {build: false});
			stmts.slice(1).forEach((stmt) => VISITOR.visit(stmt));
			return assert.strictEqual(builder.print(), xjs.String.dedent`
				"block-0":
					(GLOBAL.SET x (MAYBE.NEW (INT.CONST 42))) ;; global because \`stmts[0]\` has not been visited
			`.replaceAll(/\x20*;;.*\n/g, '\n').trim());
		});
		test.test('deletion: pushes (LOCAL.SET) with an empty (MAYBE.NEW).', () => {
			const {stmts, builder, visitors: {build: {node: VISITOR}}} = setupScript(`{
				val mut x?: int;
				delete x;
			}`, {build: false});
			stmts.slice(1).forEach((stmt) => VISITOR.visit(stmt));
			return assert.strictEqual(builder.print(), xjs.String.dedent`
				"block-0":
					(GLOBAL.SET x (MAYBE.NEW)) ;; global because \`stmts[0]\` has not been visited
			`.replaceAll(/\x20*;;.*\n/g, '\n').trim());
		});
		test.test('for collections: pushes OP.CollectionDynamicSet.', () => {
			assert.strictEqual(setupScript(`{
				val mut my_list: mut [int]        = [41, 42];
				val mut my_dict: mut [:int]       = [a= 41, b= 42];
				val mut my_set:  mut {int}        = {41 + 1, 42 / 2, 43 ^ 3};
				val mut my_map:  mut {int -> int} = {21 -> 41, 22 -> 42, 23 -> 43};

				val mut accessor: int = 22;
				set my_list.[0 + 1]   = 84;
				set my_dict.[@b]      = 84;
				set my_set.[accessor] = true;
				set my_map.[accessor] = 84;
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <List> my_list)
					(LOCAL.SET my_list (LIST.NEW (INT.CONST 41) (INT.CONST 42)))
					(LOCAL.DECL <Dict> my_dict)
					(LOCAL.SET my_dict (DICT.NEW @a->(INT.CONST 41) @b->(INT.CONST 42)))
					(LOCAL.DECL <int> $0)
					(LOCAL.SET $0 (INT.ADD (INT.CONST 41) (INT.CONST 1)))
					(LOCAL.DECL <int> $1)
					(LOCAL.SET $1 (INT.DIV (INT.CONST 42) (INT.CONST 2)))
					(LOCAL.DECL <int> $2)
					(LOCAL.SET $2 (INT.EXP (INT.CONST 43) (INT.CONST 3)))
					(LOCAL.DECL <Set> my_set)
					(LOCAL.SET my_set (SET.NEW (LOCAL.GET $0) (LOCAL.GET $1) (LOCAL.GET $2)))
					(LOCAL.DECL <Map> my_map)
					(LOCAL.SET my_map (MAP.NEW (INT.CONST 21)->(INT.CONST 41) (INT.CONST 22)->(INT.CONST 42) (INT.CONST 23)->(INT.CONST 43)))
					(LOCAL.DECL <int> accessor)
					(LOCAL.SET accessor (INT.CONST 22))
					(LOCAL.DECL <int> $3)
					(LOCAL.SET $3 (INT.ADD (INT.CONST 0) (INT.CONST 1)))
					(LIST.SET (LOCAL.GET my_list) (LOCAL.GET $3) (INT.CONST 84))
					(DICT.SET (LOCAL.GET my_dict) (SYM.CONST @b) (INT.CONST 84))
					(SET.SET (LOCAL.GET my_set) (LOCAL.GET accessor) (BOOL.CONST true))
					(MAP.SET (LOCAL.GET my_map) (LOCAL.GET accessor) (INT.CONST 84))
					(ENDPROGRAM)
			`.trim());
		});
	});


	test.suite('StatementConditional', () => {
		test.test('pushes OP.GotoConditional.', () => {
			assert.strictEqual(setupScript(`{
				if true then {
					(2 * 1 + 0);
					2.2;
				} else {
					(6 / (1 + 1));
					3.3;
				};
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(GOTO.IF (BOOL.CONST true) "block-1" "block-2")
				"block-1":
					(LOCAL.DECL <int> $0)
					(LOCAL.SET $0 (INT.MUL (INT.CONST 2) (INT.CONST 1)))
					(DROP (INT.ADD (LOCAL.GET $0) (INT.CONST 0)))
					(DROP (FLOAT.CONST 2.2))
					(GOTO "block-3")
				"block-2":
					(LOCAL.DECL <int> $1)
					(LOCAL.SET $1 (INT.ADD (INT.CONST 1) (INT.CONST 1)))
					(DROP (INT.DIV (INT.CONST 6) (LOCAL.GET $1)))
					(DROP (FLOAT.CONST 3.3))
					(GOTO "block-3")
				"block-3":
					(ENDPROGRAM)
			`.trim());
		});
		test.test('with no alternative.', () => {
			assert.strictEqual(setupScript(`{
				if false then {
					(2 * 1 + 0);
					2.2;
				};
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(GOTO.IF (BOOL.CONST false) "block-1" "block-2")
				"block-1":
					(LOCAL.DECL <int> $0)
					(LOCAL.SET $0 (INT.MUL (INT.CONST 2) (INT.CONST 1)))
					(DROP (INT.ADD (LOCAL.GET $0) (INT.CONST 0)))
					(DROP (FLOAT.CONST 2.2))
					(GOTO "block-2")
				"block-2":
					(ENDPROGRAM)
			`.trim());
		});
		test.test('negates the condition for `unless` statements.', () => {
			assert.strictEqual(setupScript(`{
				unless false then {
					(2 * 1 + 0);
					2.2;
				};
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(GOTO.IF (NOT (BOOL.CONST false)) "block-1" "block-2")
				"block-1":
					(LOCAL.DECL <int> $0)
					(LOCAL.SET $0 (INT.MUL (INT.CONST 2) (INT.CONST 1)))
					(DROP (INT.ADD (LOCAL.GET $0) (INT.CONST 0)))
					(DROP (FLOAT.CONST 2.2))
					(GOTO "block-2")
				"block-2":
					(ENDPROGRAM)
			`.trim());
		});
		test.test('SSA.', () => {
			assert.strictEqual(setupScript(`{
				val mut unknown_cond: bool = false;
				val mut x: int = 42;
				if unknown_cond then {
					set x = x * (1 + 1);
					val y: float = 2.2;
				} else {
					set x = x - (6 / 2);
					val y: float = 3.3;
				};
				x;
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <bool> unknown_cond)
					(LOCAL.SET unknown_cond (BOOL.CONST false))
					(LOCAL.DECL <int> x)
					(LOCAL.SET x (INT.CONST 42))
					(GOTO.IF (LOCAL.GET unknown_cond) "block-1" "block-2")
				"block-1":
					(LOCAL.DECL <int> $0)
					(LOCAL.SET $0 (INT.ADD (INT.CONST 1) (INT.CONST 1)))
					(LOCAL.SET x (INT.MUL (LOCAL.GET x) (LOCAL.GET $0)))
					(LOCAL.DECL <float> y)
					(LOCAL.SET y (FLOAT.CONST 2.2))
					(GOTO "block-3")
				"block-2":
					(LOCAL.DECL <int> $1)
					(LOCAL.SET $1 (INT.DIV (INT.CONST 6) (INT.CONST 2)))
					(LOCAL.SET x (INT.SUB (LOCAL.GET x) (LOCAL.GET $1)))
					(LOCAL.DECL <float> y)
					(LOCAL.SET y (FLOAT.CONST 3.3))
					(GOTO "block-3")
				"block-3":
					(DROP (LOCAL.GET x))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('if–else chains.', () => {
			assert.strictEqual(setupScript(`{
				val mut cond?: bool;
				set cond = true;
				if cond == true then {
					10;
				} else if cond == false then {
					20;
				} else {
					30;
				};
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <Maybe> cond)
					(LOCAL.SET cond (MAYBE.NEW))
					(LOCAL.SET cond (MAYBE.NEW (BOOL.CONST true)))
					(GOTO.IF (EQ (LOCAL.GET cond) (BOOL.CONST true)) "block-1" "block-2")
				"block-1":
					(DROP (INT.CONST 10))
					(GOTO "block-3")
				"block-2":
					(GOTO.IF (EQ (LOCAL.GET cond) (BOOL.CONST false)) "block-4" "block-5")
				"block-4":
					(DROP (INT.CONST 20))
					(GOTO "block-6")
				"block-5":
					(DROP (INT.CONST 30))
					(GOTO "block-6")
				"block-6":
					(GOTO "block-3")
				"block-3":
					(ENDPROGRAM)
			`.trim());
		});
	});


	test.suite('StatementLoop', () => {
		test.test('pushes OP.GotoConditional.', () => {
			assert.strictEqual(setupScript(`{
				val mut cond: bool = false;
				while cond do {
					42;
					4.2;
				};
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <bool> cond)
					(LOCAL.SET cond (BOOL.CONST false))
					(GOTO "block-1")
				"block-1":
					(GOTO.IF (LOCAL.GET cond) "block-2" "block-3")
				"block-2":
					(DROP (INT.CONST 42))
					(DROP (FLOAT.CONST 4.2))
					(GOTO "block-1")
				"block-3":
					(ENDPROGRAM)
			`.trim());
		});
		test.test('negates the condition for `until` statements.', () => {
			assert.strictEqual(setupScript(`{
				val mut cond: bool = false;
				until cond do {
					42;
				};
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <bool> cond)
					(LOCAL.SET cond (BOOL.CONST false))
					(GOTO "block-1")
				"block-1":
					(GOTO.IF (NOT (LOCAL.GET cond)) "block-2" "block-3")
				"block-2":
					(DROP (INT.CONST 42))
					(GOTO "block-1")
				"block-3":
					(ENDPROGRAM)
			`.trim());
		});
		test.test('bottom-tested conditions.', () => {
			assert.strictEqual(setupScript(`{
				val mut cond: bool = false;
				do {
					42;
					4.2;
				} while cond;
				do {
					42;
				} until cond;
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <bool> cond)
					(LOCAL.SET cond (BOOL.CONST false))
					(GOTO "block-1")
				"block-1":
					(DROP (INT.CONST 42))
					(DROP (FLOAT.CONST 4.2))
					(GOTO.IF (LOCAL.GET cond) "block-1" "block-2")
				"block-2":
					(GOTO "block-3")
				"block-3":
					(DROP (INT.CONST 42))
					(GOTO.IF (NOT (LOCAL.GET cond)) "block-3" "block-4")
				"block-4":
					(ENDPROGRAM)
			`.trim());
		});
	});


	test.test('StatementIteration', () => {
		assert.strictEqual(setupScript(`{
			for item: int in [10, 20, 30] do {
				item + 5;
			};
			for _: float in [4.4, 5.5, 6.6] do {
				null;
			};
		}`, {codegen: false}).builder.print(), xjs.String.dedent`
			"block-0":
				(LOCAL.DECL <List> $0)
				(LOCAL.SET $0 (LIST.NEW (INT.CONST 10) (INT.CONST 20) (INT.CONST 30)))
				(LOCAL.DECL <nat> $1)
				(LOCAL.SET $1 (NAT.CONST +0))
				(GOTO "block-1")
			"block-1":
				(LOCAL.DECL <nat> $2)
				(LOCAL.SET $2 (LIST.COUNT (LOCAL.GET $0)))
				(GOTO.IF (LT (LOCAL.GET $1) (LOCAL.GET $2)) "block-2" "block-3")
			"block-2":
				(LOCAL.DECL <int> item)
				(LOCAL.SET item (LIST.GET (LOCAL.GET $0) (LOCAL.GET $1)))
				(DROP (INT.ADD (LOCAL.GET item) (INT.CONST 5)))
				(LOCAL.SET $1 (NAT.ADD (LOCAL.GET $1) (NAT.CONST +1)))
				(GOTO "block-1")
			"block-3":
				(LOCAL.DECL <List> $3)
				(LOCAL.SET $3 (LIST.NEW (FLOAT.CONST 4.4) (FLOAT.CONST 5.5) (FLOAT.CONST 6.6)))
				(LOCAL.DECL <nat> $4)
				(LOCAL.SET $4 (NAT.CONST +0))
				(GOTO "block-4")
			"block-4":
				(LOCAL.DECL <nat> $5)
				(LOCAL.SET $5 (LIST.COUNT (LOCAL.GET $3)))
				(GOTO.IF (LT (LOCAL.GET $4) (LOCAL.GET $5)) "block-5" "block-6")
			"block-5":
				(DROP (NULL.CONST null))
				(LOCAL.SET $4 (NAT.ADD (LOCAL.GET $4) (NAT.CONST +1)))
				(GOTO "block-4")
			"block-6":
				(ENDPROGRAM)
		`.trim());
	});


	test.suite('StatementBreak', () => {
		test.test('[skip=false] returns OP.Goto("endwhile"). [skip=true] returns OP.Goto("while").', () => {
			assert.strictEqual(setupScript(`{
				while true do {
					41;
					break;
					42;
					skip;
					43;
				};
				for word: str in ["alpha", "beta", "gamma"] do {
					10;
					skip;
					20;
					break;
					30;
				};
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(GOTO "block-1")
				"block-1":
					(GOTO.IF (BOOL.CONST true) "block-2" "block-3")
				"block-2":
					(DROP (INT.CONST 41))
					(GOTO "block-3")
				"unreachable-4":
					(DROP (INT.CONST 42))
					(GOTO "block-1")
				"unreachable-5":
					(DROP (INT.CONST 43))
					(GOTO "block-1")
				"block-3":
					(LOCAL.DECL <List> $0)
					(LOCAL.SET $0 (LIST.NEW (STR.CONST "alpha") (STR.CONST "beta") (STR.CONST "gamma")))
					(LOCAL.DECL <nat> $1)
					(LOCAL.SET $1 (NAT.CONST +0))
					(GOTO "block-6")
				"block-6":
					(LOCAL.DECL <nat> $2)
					(LOCAL.SET $2 (LIST.COUNT (LOCAL.GET $0)))
					(GOTO.IF (LT (LOCAL.GET $1) (LOCAL.GET $2)) "block-7" "block-8")
				"block-7":
					(LOCAL.DECL <str> word)
					(LOCAL.SET word (LIST.GET (LOCAL.GET $0) (LOCAL.GET $1)))
					(DROP (INT.CONST 10))
					(GOTO "block-6")
				"unreachable-9":
					(DROP (INT.CONST 20))
					(GOTO "block-8")
				"unreachable-10":
					(DROP (INT.CONST 30))
					(LOCAL.SET $1 (NAT.ADD (LOCAL.GET $1) (NAT.CONST +1)))
					(GOTO "block-6")
				"block-8":
					(ENDPROGRAM)
			`.trim());
		});
		test.test('nested loops.', () => {
			assert.strictEqual(setupScript(`{
				while true do {
					10;
					break;
					20;
					if true then {
						30;
						while true do {
							40;
							skip;
							50;
						};
						60;
					};
					70;
				};
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(GOTO "block-1")
				"block-1":
					(GOTO.IF (BOOL.CONST true) "block-2" "block-3")
				"block-2":
					(DROP (INT.CONST 10))
					(GOTO "block-3")
				"unreachable-4":
					(DROP (INT.CONST 20))
					(GOTO.IF (BOOL.CONST true) "block-5" "block-6")
				"block-5":
					(DROP (INT.CONST 30))
					(GOTO "block-7")
				"block-7":
					(GOTO.IF (BOOL.CONST true) "block-8" "block-9")
				"block-8":
					(DROP (INT.CONST 40))
					(GOTO "block-7")
				"unreachable-10":
					(DROP (INT.CONST 50))
					(GOTO "block-7")
				"block-9":
					(DROP (INT.CONST 60))
					(GOTO "block-6")
				"block-6":
					(DROP (INT.CONST 70))
					(GOTO "block-1")
				"block-3":
					(ENDPROGRAM)
			`.trim());
		});
	});
});
