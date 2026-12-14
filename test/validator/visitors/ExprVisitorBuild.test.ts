import * as assert from 'node:assert';
import * as test from 'node:test';
import * as xjs from 'extrajs';
import {
	assert_instanceof,
	CORE_LIB_NAMES,
	AST,
	type SymbolSchema,
	SymbolSchemaVar,
	OP,
} from '../../../src/index.ts';
import {
	FUNC_CALLS,
	CTOR_CALLS,
	setupScript,
} from '../../utils.ts';



test.suite('ExprVisitorBuild#visit', () => {
	test.test('Constant returns an OP.Const.', () => {
		const value: AST.EXPR.Constant = AST.EXPR.Constant.fromSource('42');
		return assert.deepStrictEqual(new AST.ExprVisitorBuild().visit(value), new OP.Const(value.interpreterValue));
	});


	test.suite('Variable', () => {
		test.test('returns an OP.Get.', () => {
			const {stmts, visitors: {build: {expr: VISITOR}}} = setupScript(`{
				val mut x: int = 42;
				x;
			}`, {codegen: false});
			const expr = (stmts[1] as AST.STMT.StatementExpression).expr as AST.EXPR.Variable;
			const symbol: SymbolSchema | undefined = expr.validator.getSymbol(expr.id);
			assert_instanceof(symbol, SymbolSchemaVar);
			return assert.deepStrictEqual(VISITOR.visit(expr), new OP.Get(OP.VarScope.LOCAL, symbol));
		});

		test.test('gets core lib class references.', () => {
			assert.strictEqual(setupScript(`{
				${CORE_LIB_NAMES.join(';')};
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(DROP (GLOBAL.GET Null))
					(DROP (GLOBAL.GET Boolean))
					(DROP (GLOBAL.GET Symbol))
					(DROP (GLOBAL.GET Integer))
					(DROP (GLOBAL.GET Natural))
					(DROP (GLOBAL.GET Float))
					(DROP (GLOBAL.GET String))
					(DROP (GLOBAL.GET Object))
					(DROP (GLOBAL.GET List))
					(DROP (GLOBAL.GET Dict))
					(DROP (GLOBAL.GET Set))
					(DROP (GLOBAL.GET Map))
					(DROP (GLOBAL.GET Exception))
					(DROP (GLOBAL.GET Maybe))
					(DROP (GLOBAL.GET None))
					(DROP (GLOBAL.GET Some))
					(DROP (GLOBAL.GET Result))
					(DROP (GLOBAL.GET Fail))
					(DROP (GLOBAL.GET Ok))
					(DROP (GLOBAL.GET Function))
					(DROP (GLOBAL.GET Class))
					(ENDPROGRAM)
			`.trim());
		});
	});


	test.test('Template returns an OP.Template.', () => {
		assert.strictEqual(setupScript(`{
				val user: (name: str) = (name= "Alan");
				"""Hello, {{user.name}}, you have {{2 * 3}} new {{"messages"}}.""";
		}`, {codegen: false}).builder.print(), xjs.String.dedent`
			"block-0":
				(LOCAL.DECL <record> user)
				(LOCAL.SET user (RECORD.NEW @name->(STR.CONST "Alan")))
				(LOCAL.DECL <str> $0)
				(LOCAL.SET $0 (RECORD.GET @name (LOCAL.GET user)))
				(LOCAL.DECL <int> $1)
				(LOCAL.SET $1 (INT.MUL (INT.CONST 2) (INT.CONST 3)))
				(LOCAL.DECL <str> $2)
				(LOCAL.SET $2 (STR.FROM (LOCAL.GET $1)))
				(DROP (STR.TEMPLATE (STR.CONST "Hello, ") (LOCAL.GET $0) (STR.CONST ", you have ") (LOCAL.GET $2) (STR.CONST " new ") (STR.CONST "messages") (STR.CONST ".")))
				(ENDPROGRAM)
		`.trim());
	});


	test.test('three-address code format.', () => {
		assert.strictEqual(setupScript(`{
			"""hello {{"""great {{42}} big"""}} world""";
		}`, {codegen: false}).builder.print(), xjs.String.dedent`
			"block-0":
				(LOCAL.DECL <str> $0)
				(LOCAL.SET $0 (STR.FROM (INT.CONST 42)))
				(LOCAL.DECL <str> $1)
				(LOCAL.SET $1 (STR.TEMPLATE (STR.CONST "great ") (LOCAL.GET $0) (STR.CONST " big")))
				(DROP (STR.TEMPLATE (STR.CONST "hello ") (LOCAL.GET $1) (STR.CONST " world")))
				(ENDPROGRAM)
		`.trim());
	});


	test.test('Tuple returns an OP.CollectionLinearNew.', () => {
		assert.strictEqual(setupScript(`{
			val mut x: bool  = false;
			val mut y: int   = 5;
			val mut z: float = 0.2;
			(x, y + 2, 3.0 * z - 1.0);
		}`, {codegen: false}).builder.print(), xjs.String.dedent`
			"block-0":
				(LOCAL.DECL <bool> x)
				(LOCAL.SET x (BOOL.CONST false))
				(LOCAL.DECL <int> y)
				(LOCAL.SET y (INT.CONST 5))
				(LOCAL.DECL <float> z)
				(LOCAL.SET z (FLOAT.CONST 0.2))
				(LOCAL.DECL <int> $0)
				(LOCAL.SET $0 (INT.ADD (LOCAL.GET y) (INT.CONST 2)))
				(LOCAL.DECL <float> $1)
				(LOCAL.SET $1 (FLOAT.MUL (FLOAT.CONST 3.0) (LOCAL.GET z)))
				(LOCAL.DECL <float> $2)
				(LOCAL.SET $2 (FLOAT.SUB (LOCAL.GET $1) (FLOAT.CONST 1.0)))
				(DROP (TUPLE.NEW (LOCAL.GET x) (LOCAL.GET $0) (LOCAL.GET $2)))
				(ENDPROGRAM)
		`.trim());
	});


	test.test('Record returns an OP.RecordNew.', () => {
		assert.strictEqual(setupScript(`{
			val x: bool  = false;
			val y: int   = 5;
			val z: float = 0.2;
			(a= x, b= y + 2, c= 3.0 * z - 1.0);
		}`, {codegen: false}).builder.print(), xjs.String.dedent`
			"block-0":
				(LOCAL.DECL <bool> x)
				(LOCAL.SET x (BOOL.CONST false))
				(LOCAL.DECL <int> y)
				(LOCAL.SET y (INT.CONST 5))
				(LOCAL.DECL <float> z)
				(LOCAL.SET z (FLOAT.CONST 0.2))
				(LOCAL.DECL <int> $0)
				(LOCAL.SET $0 (INT.ADD (LOCAL.GET y) (INT.CONST 2)))
				(LOCAL.DECL <float> $1)
				(LOCAL.SET $1 (FLOAT.MUL (FLOAT.CONST 3.0) (LOCAL.GET z)))
				(LOCAL.DECL <float> $2)
				(LOCAL.SET $2 (FLOAT.SUB (LOCAL.GET $1) (FLOAT.CONST 1.0)))
				(DROP (RECORD.NEW @a->(LOCAL.GET x) @b->(LOCAL.GET $0) @c->(LOCAL.GET $2)))
				(ENDPROGRAM)
		`.trim());
	});


	test.test('List returns an OP.CollectionLinearNew.', () => {
		assert.strictEqual(setupScript(`{
			[false, 5 + 2, 3.0 * 0.2 - 1.0];
		}`, {codegen: false}).builder.print(), xjs.String.dedent`
			"block-0":
				(LOCAL.DECL <int> $0)
				(LOCAL.SET $0 (INT.ADD (INT.CONST 5) (INT.CONST 2)))
				(LOCAL.DECL <float> $1)
				(LOCAL.SET $1 (FLOAT.MUL (FLOAT.CONST 3.0) (FLOAT.CONST 0.2)))
				(LOCAL.DECL <float> $2)
				(LOCAL.SET $2 (FLOAT.SUB (LOCAL.GET $1) (FLOAT.CONST 1.0)))
				(DROP (LIST.NEW (BOOL.CONST false) (LOCAL.GET $0) (LOCAL.GET $2)))
				(ENDPROGRAM)
		`.trim());
	});


	test.test('Dict returns an OP.DictNew.', () => {
		assert.strictEqual(setupScript(`{
			[a= false, b= 5 + 2, c= 3.0 * 0.2 - 1.0];
		}`, {codegen: false}).builder.print(), xjs.String.dedent`
			"block-0":
				(LOCAL.DECL <int> $0)
				(LOCAL.SET $0 (INT.ADD (INT.CONST 5) (INT.CONST 2)))
				(LOCAL.DECL <float> $1)
				(LOCAL.SET $1 (FLOAT.MUL (FLOAT.CONST 3.0) (FLOAT.CONST 0.2)))
				(LOCAL.DECL <float> $2)
				(LOCAL.SET $2 (FLOAT.SUB (LOCAL.GET $1) (FLOAT.CONST 1.0)))
				(DROP (DICT.NEW @a->(BOOL.CONST false) @b->(LOCAL.GET $0) @c->(LOCAL.GET $2)))
				(ENDPROGRAM)
		`.trim());
	});


	test.test('Set returns an OP.CollectionLinearNew.', () => {
		assert.strictEqual(setupScript(`{
			{false, 5 + 2, 3.0 * 0.2 - 1.0};
		}`, {codegen: false}).builder.print(), xjs.String.dedent`
			"block-0":
				(LOCAL.DECL <int> $0)
				(LOCAL.SET $0 (INT.ADD (INT.CONST 5) (INT.CONST 2)))
				(LOCAL.DECL <float> $1)
				(LOCAL.SET $1 (FLOAT.MUL (FLOAT.CONST 3.0) (FLOAT.CONST 0.2)))
				(LOCAL.DECL <float> $2)
				(LOCAL.SET $2 (FLOAT.SUB (LOCAL.GET $1) (FLOAT.CONST 1.0)))
				(DROP (SET.NEW (BOOL.CONST false) (LOCAL.GET $0) (LOCAL.GET $2)))
				(ENDPROGRAM)
		`.trim());
	});


	test.suite('Map', () => {
		test.test('returns an OP.MapNew.', () => {
			assert.strictEqual(setupScript(`{
				{"a" -> false, "b" -> 5 + 2, "c" -> 3.0 * 0.2 - 1.0};
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <int> $0)
					(LOCAL.SET $0 (INT.ADD (INT.CONST 5) (INT.CONST 2)))
					(LOCAL.DECL <float> $1)
					(LOCAL.SET $1 (FLOAT.MUL (FLOAT.CONST 3.0) (FLOAT.CONST 0.2)))
					(LOCAL.DECL <float> $2)
					(LOCAL.SET $2 (FLOAT.SUB (LOCAL.GET $1) (FLOAT.CONST 1.0)))
					(DROP (MAP.NEW (STR.CONST "a")->(BOOL.CONST false) (STR.CONST "b")->(LOCAL.GET $0) (STR.CONST "c")->(LOCAL.GET $2)))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('evaluates antecedents and consequents interchangeably in source order.', () => {
			assert.strictEqual(setupScript(`{
				{[10] -> 10 + 1, [12] -> 5 * 2 + 3, [7 * 2] -> 15};
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <List> $0)
					(LOCAL.SET $0 (LIST.NEW (INT.CONST 10)))
					(LOCAL.DECL <int> $1)
					(LOCAL.SET $1 (INT.ADD (INT.CONST 10) (INT.CONST 1)))
					(LOCAL.DECL <List> $2)
					(LOCAL.SET $2 (LIST.NEW (INT.CONST 12)))
					(LOCAL.DECL <int> $3)
					(LOCAL.SET $3 (INT.MUL (INT.CONST 5) (INT.CONST 2)))
					(LOCAL.DECL <int> $4)
					(LOCAL.SET $4 (INT.ADD (LOCAL.GET $3) (INT.CONST 3)))
					(LOCAL.DECL <int> $5)
					(LOCAL.SET $5 (INT.MUL (INT.CONST 7) (INT.CONST 2)))
					(LOCAL.DECL <List> $6)
					(LOCAL.SET $6 (LIST.NEW (LOCAL.GET $5)))
					(DROP (MAP.NEW (LOCAL.GET $0)->(LOCAL.GET $1) (LOCAL.GET $2)->(LOCAL.GET $4) (LOCAL.GET $6)->(INT.CONST 15)))
					(ENDPROGRAM)
			`.trim());
		});
	});


	test.suite('ExpressionBlock', () => {
		test.test('returns the last expression-statement’s expression, if it exists.', () => {
			assert.strictEqual(setupScript(`{
				val mut x: int = 42;
				val mut y: int = {
					set x = x + 2;
					x / 2;
				};
				set y = {
					y;
					set y = y + x;
					y * 2;
				} + y;
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <int> x)
					(LOCAL.SET x (INT.CONST 42))
					(LOCAL.SET x (INT.ADD (LOCAL.GET x) (INT.CONST 2)))
					(LOCAL.DECL <int> y)
					(LOCAL.SET y (INT.DIV (LOCAL.GET x) (INT.CONST 2)))
					(DROP (LOCAL.GET y))
					(LOCAL.SET y (INT.ADD (LOCAL.GET y) (LOCAL.GET x)))
					(LOCAL.DECL <int> $0)
					(LOCAL.SET $0 (INT.MUL (LOCAL.GET y) (INT.CONST 2)))
					(LOCAL.SET y (INT.ADD (LOCAL.GET $0) (LOCAL.GET y)))
					(ENDPROGRAM)
			`.trim());
			return assert.strictEqual(setupScript(`{
				val mut x: int = 42;
				val mut y: int = 69;
				x + { x; x * y; };
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <int> x)
					(LOCAL.SET x (INT.CONST 42))
					(LOCAL.DECL <int> y)
					(LOCAL.SET y (INT.CONST 69))
					(DROP (LOCAL.GET x))
					(LOCAL.DECL <int> $0)
					(LOCAL.SET $0 (INT.MUL (LOCAL.GET x) (LOCAL.GET y)))
					(DROP (INT.ADD (LOCAL.GET x) (LOCAL.GET $0)))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('omits last instruction if the last statement is an empty expression-statement.', () => {
			assert.strictEqual(setupScript(`{
				val mut x: int = 42;
				{
					set x = x + 2;
					;
				};
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <int> x)
					(LOCAL.SET x (INT.CONST 42))
					(LOCAL.SET x (INT.ADD (LOCAL.GET x) (INT.CONST 2)))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('omits last instruction if the last statement is not an expression-statement.', () => {
			assert.strictEqual(setupScript(`{
				val mut x: int = 42;
				{
					set x = x + 2;
				};
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <int> x)
					(LOCAL.SET x (INT.CONST 42))
					(LOCAL.SET x (INT.ADD (LOCAL.GET x) (INT.CONST 2)))
					(ENDPROGRAM)
			`.trim());
		});
	});


	test.suite('Access', () => {
		/** Output for accessing an optional entry. */
		function optional_access_output(
			block_n:      number,
			base_type:    'TUPLE' | 'RECORD',
			base_name:    string,
			accessor_idx: string,
			access_type:  string,
			return_n:     number,
			return_doer:  (value: string) => string = (value) => `(DROP ${value})`,
		): string {
			const block_then:  string = `block-${block_n}`;
			const block_else:  string = `block-${block_n + 1}`;
			const block_endif: string = `block-${block_n + 2}`;
			const return_name: string = `$${return_n}`;
			const get_name:    string = `$${return_n + 1}`;
			return xjs.String.dedent`
				${''}
					(LOCAL.DECL <Maybe> ${return_name})
					(GOTO.IF (${base_type}.HAS ${accessor_idx} (LOCAL.GET ${base_name})) "${block_then}" "${block_else}")
				"${block_then}":
					(LOCAL.DECL <${access_type}> ${get_name})
					(LOCAL.SET ${get_name} (${base_type}.GET ${accessor_idx} (LOCAL.GET ${base_name})))
					(LOCAL.SET ${return_name} (MAYBE.NEW (LOCAL.GET ${get_name})))
					(GOTO "${block_endif}")
				"${block_else}":
					(LOCAL.SET ${return_name} (MAYBE.NEW))
					(GOTO "${block_endif}")
				"${block_endif}":
					${return_doer(`(LOCAL.GET ${return_name})`)}
			`.trim();
		}
		test.suite('access kind: normal access (`a.‹b›`).', () => {
			test.suite('tuple access.', () => {
				test.test('required entry returns an OP.TupleGet.', () => {
					assert.strictEqual(setupScript(`{
						(41 + 1, 42 / 2, 43 - 3).1;
					}`, {codegen: false}).builder.print(), xjs.String.dedent`
						"block-0":
							(LOCAL.DECL <int> $0)
							(LOCAL.SET $0 (INT.ADD (INT.CONST 41) (INT.CONST 1)))
							(LOCAL.DECL <int> $1)
							(LOCAL.SET $1 (INT.DIV (INT.CONST 42) (INT.CONST 2)))
							(LOCAL.DECL <int> $2)
							(LOCAL.SET $2 (INT.SUB (INT.CONST 43) (INT.CONST 3)))
							(LOCAL.DECL <tuple> $3)
							(LOCAL.SET $3 (TUPLE.NEW (LOCAL.GET $0) (LOCAL.GET $1) (LOCAL.GET $2)))
							(DROP (TUPLE.GET 1 (LOCAL.GET $3)))
							(ENDPROGRAM)
					`.trim());
				});
				test.test('optional entry returns a Maybe.', () => {
					assert.strictEqual(setupScript(`{
						type T = (int, int, ?:int);
						val my_tupleA: T  = (41 + 1, 42 / 2, 43 ^ 3);
						val my_tupleB: T  = (41 + 1, 42 / 2);
						my_tupleA.2;
						my_tupleB.2;
					}`, {codegen: false}).builder.print(), xjs.String.dedent`
						"block-0":
							(LOCAL.DECL <int> $0)
							(LOCAL.SET $0 (INT.ADD (INT.CONST 41) (INT.CONST 1)))
							(LOCAL.DECL <int> $1)
							(LOCAL.SET $1 (INT.DIV (INT.CONST 42) (INT.CONST 2)))
							(LOCAL.DECL <int> $2)
							(LOCAL.SET $2 (INT.EXP (INT.CONST 43) (INT.CONST 3)))
							(LOCAL.DECL <tuple> my_tupleA)
							(LOCAL.SET my_tupleA (TUPLE.NEW (LOCAL.GET $0) (LOCAL.GET $1) (LOCAL.GET $2)))
							(LOCAL.DECL <int> $3)
							(LOCAL.SET $3 (INT.ADD (INT.CONST 41) (INT.CONST 1)))
							(LOCAL.DECL <int> $4)
							(LOCAL.SET $4 (INT.DIV (INT.CONST 42) (INT.CONST 2)))
							(LOCAL.DECL <tuple> my_tupleB)
							(LOCAL.SET my_tupleB (TUPLE.NEW (LOCAL.GET $3) (LOCAL.GET $4)))
							${optional_access_output(1, 'TUPLE', 'my_tupleA', '2', 'int', 5)}
							${optional_access_output(4, 'TUPLE', 'my_tupleB', '2', 'int', 7)}
							(ENDPROGRAM)
					`.trim());
				});
			});
			test.suite('record access.', () => {
				test.test('required entry returns an OP.RecordGet.', () => {
					assert.strictEqual(setupScript(`{
						(a= 41 + 1, b= 42 / 2, c= 43 - 3).b;
					}`, {codegen: false}).builder.print(), xjs.String.dedent`
						"block-0":
							(LOCAL.DECL <int> $0)
							(LOCAL.SET $0 (INT.ADD (INT.CONST 41) (INT.CONST 1)))
							(LOCAL.DECL <int> $1)
							(LOCAL.SET $1 (INT.DIV (INT.CONST 42) (INT.CONST 2)))
							(LOCAL.DECL <int> $2)
							(LOCAL.SET $2 (INT.SUB (INT.CONST 43) (INT.CONST 3)))
							(LOCAL.DECL <record> $3)
							(LOCAL.SET $3 (RECORD.NEW @a->(LOCAL.GET $0) @b->(LOCAL.GET $1) @c->(LOCAL.GET $2)))
							(DROP (RECORD.GET @b (LOCAL.GET $3)))
							(ENDPROGRAM)
					`.trim());
				});
				test.test('optional entry returns a Maybe.', () => {
					assert.strictEqual(setupScript(`{
						type R = (a: int, b?: int, c: int);
						val my_recordX: R  = (a= 41 + 1, c= 42 / 2, b= 43 ^ 3);
						val my_recordY: R  = (a= 41 + 1, c= 42 / 2);
						my_recordX.b;
						my_recordY.b;
					}`, {codegen: false}).builder.print(), xjs.String.dedent`
						"block-0":
							(LOCAL.DECL <int> $0)
							(LOCAL.SET $0 (INT.ADD (INT.CONST 41) (INT.CONST 1)))
							(LOCAL.DECL <int> $1)
							(LOCAL.SET $1 (INT.DIV (INT.CONST 42) (INT.CONST 2)))
							(LOCAL.DECL <int> $2)
							(LOCAL.SET $2 (INT.EXP (INT.CONST 43) (INT.CONST 3)))
							(LOCAL.DECL <record> my_recordX)
							(LOCAL.SET my_recordX (RECORD.NEW @a->(LOCAL.GET $0) @c->(LOCAL.GET $1) @b->(LOCAL.GET $2)))
							(LOCAL.DECL <int> $3)
							(LOCAL.SET $3 (INT.ADD (INT.CONST 41) (INT.CONST 1)))
							(LOCAL.DECL <int> $4)
							(LOCAL.SET $4 (INT.DIV (INT.CONST 42) (INT.CONST 2)))
							(LOCAL.DECL <record> my_recordY)
							(LOCAL.SET my_recordY (RECORD.NEW @a->(LOCAL.GET $3) @c->(LOCAL.GET $4)))
							${optional_access_output(1, 'RECORD', 'my_recordX', '@b', 'int', 5)}
							${optional_access_output(4, 'RECORD', 'my_recordY', '@b', 'int', 7)}
							(ENDPROGRAM)
					`.trim());
				});
			});
			test.test('List access returns an OP.CollectionDynamicGet.', () => {
				assert.strictEqual(setupScript(`{
					[41 + 1, 42 / 2, 43 - 3].[1];
				}`, {codegen: false}).builder.print(), xjs.String.dedent`
					"block-0":
						(LOCAL.DECL <int> $0)
						(LOCAL.SET $0 (INT.ADD (INT.CONST 41) (INT.CONST 1)))
						(LOCAL.DECL <int> $1)
						(LOCAL.SET $1 (INT.DIV (INT.CONST 42) (INT.CONST 2)))
						(LOCAL.DECL <int> $2)
						(LOCAL.SET $2 (INT.SUB (INT.CONST 43) (INT.CONST 3)))
						(LOCAL.DECL <List> $3)
						(LOCAL.SET $3 (LIST.NEW (LOCAL.GET $0) (LOCAL.GET $1) (LOCAL.GET $2)))
						(DROP (LIST.GET (LOCAL.GET $3) (INT.CONST 1)))
						(ENDPROGRAM)
				`.trim());
			});
			test.test('Dict access returns an OP.CollectionDynamicGet.', () => {
				assert.strictEqual(setupScript(`{
					[a= 41 + 1, b= 42 / 2, c= 43 - 3].[@b];
				}`, {codegen: false}).builder.print(), xjs.String.dedent`
					"block-0":
						(LOCAL.DECL <int> $0)
						(LOCAL.SET $0 (INT.ADD (INT.CONST 41) (INT.CONST 1)))
						(LOCAL.DECL <int> $1)
						(LOCAL.SET $1 (INT.DIV (INT.CONST 42) (INT.CONST 2)))
						(LOCAL.DECL <int> $2)
						(LOCAL.SET $2 (INT.SUB (INT.CONST 43) (INT.CONST 3)))
						(LOCAL.DECL <Dict> $3)
						(LOCAL.SET $3 (DICT.NEW @a->(LOCAL.GET $0) @b->(LOCAL.GET $1) @c->(LOCAL.GET $2)))
						(DROP (DICT.GET (LOCAL.GET $3) (SYM.CONST @b)))
						(ENDPROGRAM)
				`.trim());
			});
			test.test('Set access returns an OP.CollectionDynamicGet.', () => {
				assert.strictEqual(setupScript(`{
					{41 + 1, 42 / 2, 43 - 3}.[21];
				}`, {codegen: false}).builder.print(), xjs.String.dedent`
					"block-0":
						(LOCAL.DECL <int> $0)
						(LOCAL.SET $0 (INT.ADD (INT.CONST 41) (INT.CONST 1)))
						(LOCAL.DECL <int> $1)
						(LOCAL.SET $1 (INT.DIV (INT.CONST 42) (INT.CONST 2)))
						(LOCAL.DECL <int> $2)
						(LOCAL.SET $2 (INT.SUB (INT.CONST 43) (INT.CONST 3)))
						(LOCAL.DECL <Set> $3)
						(LOCAL.SET $3 (SET.NEW (LOCAL.GET $0) (LOCAL.GET $1) (LOCAL.GET $2)))
						(DROP (SET.GET (LOCAL.GET $3) (INT.CONST 21)))
						(ENDPROGRAM)
				`.trim());
			});
			test.test('Map access returns an OP.CollectionDynamicGet.', () => {
				assert.strictEqual(setupScript(`{
					{21 -> 41 + 1, 22 -> 42 / 2, 23 -> 43 - 3}.[22];
				}`, {codegen: false}).builder.print(), xjs.String.dedent`
					"block-0":
						(LOCAL.DECL <int> $0)
						(LOCAL.SET $0 (INT.ADD (INT.CONST 41) (INT.CONST 1)))
						(LOCAL.DECL <int> $1)
						(LOCAL.SET $1 (INT.DIV (INT.CONST 42) (INT.CONST 2)))
						(LOCAL.DECL <int> $2)
						(LOCAL.SET $2 (INT.SUB (INT.CONST 43) (INT.CONST 3)))
						(LOCAL.DECL <Map> $3)
						(LOCAL.SET $3 (MAP.NEW (INT.CONST 21)->(LOCAL.GET $0) (INT.CONST 22)->(LOCAL.GET $1) (INT.CONST 23)->(LOCAL.GET $2)))
						(DROP (MAP.GET (LOCAL.GET $3) (INT.CONST 22)))
						(ENDPROGRAM)
				`.trim());
			});
			test.test('nested access.', () => {
				assert.strictEqual(setupScript(`{
					[("hello", {41, 42, 43})].[0].1.[42];
				}`, {codegen: false}).builder.print(), xjs.String.dedent`
					"block-0":
						(LOCAL.DECL <Set> $0)
						(LOCAL.SET $0 (SET.NEW (INT.CONST 41) (INT.CONST 42) (INT.CONST 43)))
						(LOCAL.DECL <tuple> $1)
						(LOCAL.SET $1 (TUPLE.NEW (STR.CONST "hello") (LOCAL.GET $0)))
						(LOCAL.DECL <List> $2)
						(LOCAL.SET $2 (LIST.NEW (LOCAL.GET $1)))
						(LOCAL.DECL <tuple> $3)
						(LOCAL.SET $3 (LIST.GET (LOCAL.GET $2) (INT.CONST 0)))
						(LOCAL.DECL <Set> $4)
						(LOCAL.SET $4 (TUPLE.GET 1 (LOCAL.GET $3)))
						(DROP (SET.GET (LOCAL.GET $4) (INT.CONST 42)))
						(ENDPROGRAM)
				`.trim());
			});
			test.test('union access.', () => {
				assert.strictEqual(setupScript(`{
					val mut tup:   (int, ?: float)     | (int, ?: str)     = (42,);
					val mut rec:   (a: int, b?: float) | (a: int, c?: str) = (a= 42);
					val mut list:  [int]               | [float]           = [42];
					val mut dict:  [:int]              | [:float]          = [a= 42];
					val mut 'set': {int}               | {float}           = {42};
					val mut map:   {int -> str}        | {float -> str}    = {42 -> "hello"};
					tup.0;
					rec.a;
					list.[0];
					dict.[@a];
					'set'.[42];
					map.[42];
				}`, {codegen: false}).builder.print(), xjs.String.dedent`
					"block-0":
						(LOCAL.DECL <tuple> tup)
						(LOCAL.SET tup (TUPLE.NEW (INT.CONST 42)))
						(LOCAL.DECL <record> rec)
						(LOCAL.SET rec (RECORD.NEW @a->(INT.CONST 42)))
						(LOCAL.DECL <List> list)
						(LOCAL.SET list (LIST.NEW (INT.CONST 42)))
						(LOCAL.DECL <Dict> dict)
						(LOCAL.SET dict (DICT.NEW @a->(INT.CONST 42)))
						(LOCAL.DECL <Set> 'set')
						(LOCAL.SET 'set' (SET.NEW (INT.CONST 42)))
						(LOCAL.DECL <Map> map)
						(LOCAL.SET map (MAP.NEW (INT.CONST 42)->(STR.CONST "hello")))
						(DROP (TUPLE.GET 0 (LOCAL.GET tup)))
						(DROP (RECORD.GET @a (LOCAL.GET rec)))
						(DROP (LIST.GET (LOCAL.GET list) (INT.CONST 0)))
						(DROP (DICT.GET (LOCAL.GET dict) (SYM.CONST @a)))
						(DROP (SET.GET (LOCAL.GET 'set') (INT.CONST 42)))
						(DROP (MAP.GET (LOCAL.GET map) (INT.CONST 42)))
						(ENDPROGRAM)
				`.trim());
			});
		});
		test.suite('access kind: maybe access (`a?.‹b›`).', () => {
			/** Output for accessing a property of a Maybe’s value using maybe-access. */
			function maybe_access_output(
				block_n:      number,
				base_name:    string,
				return_n:     number,
				return_setup: (return_setter: (value?: string) => string) => string,
			): string {
				const block_then:  string = `block-${block_n}`;
				const block_else:  string = `block-${block_n + 1}`;
				const block_endif: string = `block-${block_n + 2}`;
				const return_name: string = `$${return_n}`;
				return xjs.String.dedent`
					${''}
						(LOCAL.DECL <Maybe> ${return_name})
						(GOTO.IF (NONE.IS (LOCAL.GET ${base_name})) "${block_then}" "${block_else}")
					"${block_then}":
						(LOCAL.SET ${return_name} (MAYBE.NEW))
						(GOTO "${block_endif}")
					"${block_else}":
						${return_setup((ret_val) => `(LOCAL.SET ${return_name} (MAYBE.NEW ${ret_val}))`)}
						(GOTO "${block_endif}")
					"${block_endif}":
						(DROP (LOCAL.GET ${return_name}))
				`.trim();
			}
			test.test('tuple access.', () => {
				assert.strictEqual(setupScript(`{
					type T = (int, int, ?:int);
					val some_tupleA: T? = Some.<T>((41 + 1, 42 / 2, 43 ^ 3));
					val some_tupleB: T? = Some.<T>((41 + 1, 42 / 2));
					some_tupleA?.1;
					some_tupleB?.1;
					some_tupleA?.2;
					some_tupleB?.2;
				}`, {codegen: false}).builder.print(), xjs.String.dedent`
					"block-0":
						(LOCAL.DECL <int> $0)
						(LOCAL.SET $0 (INT.ADD (INT.CONST 41) (INT.CONST 1)))
						(LOCAL.DECL <int> $1)
						(LOCAL.SET $1 (INT.DIV (INT.CONST 42) (INT.CONST 2)))
						(LOCAL.DECL <int> $2)
						(LOCAL.SET $2 (INT.EXP (INT.CONST 43) (INT.CONST 3)))
						(LOCAL.DECL <tuple> $3)
						(LOCAL.SET $3 (TUPLE.NEW (LOCAL.GET $0) (LOCAL.GET $1) (LOCAL.GET $2)))
						(LOCAL.DECL <Maybe> some_tupleA)
						(LOCAL.SET some_tupleA (MAYBE.NEW (LOCAL.GET $3)))
						(LOCAL.DECL <int> $4)
						(LOCAL.SET $4 (INT.ADD (INT.CONST 41) (INT.CONST 1)))
						(LOCAL.DECL <int> $5)
						(LOCAL.SET $5 (INT.DIV (INT.CONST 42) (INT.CONST 2)))
						(LOCAL.DECL <tuple> $6)
						(LOCAL.SET $6 (TUPLE.NEW (LOCAL.GET $4) (LOCAL.GET $5)))
						(LOCAL.DECL <Maybe> some_tupleB)
						(LOCAL.SET some_tupleB (MAYBE.NEW (LOCAL.GET $6)))
						${maybe_access_output(1, 'some_tupleA', 7, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <tuple> $8)
								(LOCAL.SET $8 (MAYBE.UNWRAP (LOCAL.GET some_tupleA)))
								(LOCAL.DECL <int> $9)
								(LOCAL.SET $9 (TUPLE.GET 1 (LOCAL.GET $8)))
								${return_setter('(LOCAL.GET $9)')}
						`.trim())}
						${maybe_access_output(4, 'some_tupleB', 10, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <tuple> $11)
								(LOCAL.SET $11 (MAYBE.UNWRAP (LOCAL.GET some_tupleB)))
								(LOCAL.DECL <int> $12)
								(LOCAL.SET $12 (TUPLE.GET 1 (LOCAL.GET $11)))
								${return_setter('(LOCAL.GET $12)')}
						`.trim())}
						${maybe_access_output(7, 'some_tupleA', 13, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <tuple> $14)
								(LOCAL.SET $14 (MAYBE.UNWRAP (LOCAL.GET some_tupleA)))
								${optional_access_output(10, 'TUPLE', '$14', '2', 'int', 15, (ret_val) => return_setter(ret_val))}
						`.trim())}
						${maybe_access_output(13, 'some_tupleB', 17, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <tuple> $18)
								(LOCAL.SET $18 (MAYBE.UNWRAP (LOCAL.GET some_tupleB)))
								${optional_access_output(16, 'TUPLE', '$18', '2', 'int', 19, (ret_val) => return_setter(ret_val))}
						`.trim())}
						(ENDPROGRAM)
				`.trim());
			});
			test.test('record access.', () => {
				assert.strictEqual(setupScript(`{
					type R = (a: int, b?: int, c: int);
					val some_recordX: R? = Some.<R>((a= 41 + 1, c= 42 / 2, b= 43 ^ 3));
					val some_recordY: R? = Some.<R>((a= 41 + 1, c= 42 / 2));
					some_recordX?.a;
					some_recordY?.a;
					some_recordX?.b;
					some_recordY?.b;
				}`, {codegen: false}).builder.print(), xjs.String.dedent`
					"block-0":
						(LOCAL.DECL <int> $0)
						(LOCAL.SET $0 (INT.ADD (INT.CONST 41) (INT.CONST 1)))
						(LOCAL.DECL <int> $1)
						(LOCAL.SET $1 (INT.DIV (INT.CONST 42) (INT.CONST 2)))
						(LOCAL.DECL <int> $2)
						(LOCAL.SET $2 (INT.EXP (INT.CONST 43) (INT.CONST 3)))
						(LOCAL.DECL <record> $3)
						(LOCAL.SET $3 (RECORD.NEW @a->(LOCAL.GET $0) @c->(LOCAL.GET $1) @b->(LOCAL.GET $2)))
						(LOCAL.DECL <Maybe> some_recordX)
						(LOCAL.SET some_recordX (MAYBE.NEW (LOCAL.GET $3)))
						(LOCAL.DECL <int> $4)
						(LOCAL.SET $4 (INT.ADD (INT.CONST 41) (INT.CONST 1)))
						(LOCAL.DECL <int> $5)
						(LOCAL.SET $5 (INT.DIV (INT.CONST 42) (INT.CONST 2)))
						(LOCAL.DECL <record> $6)
						(LOCAL.SET $6 (RECORD.NEW @a->(LOCAL.GET $4) @c->(LOCAL.GET $5)))
						(LOCAL.DECL <Maybe> some_recordY)
						(LOCAL.SET some_recordY (MAYBE.NEW (LOCAL.GET $6)))
						${maybe_access_output(1, 'some_recordX', 7, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <record> $8)
								(LOCAL.SET $8 (MAYBE.UNWRAP (LOCAL.GET some_recordX)))
								(LOCAL.DECL <int> $9)
								(LOCAL.SET $9 (RECORD.GET @a (LOCAL.GET $8)))
								${return_setter('(LOCAL.GET $9)')}
						`.trim())}
						${maybe_access_output(4, 'some_recordY', 10, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <record> $11)
								(LOCAL.SET $11 (MAYBE.UNWRAP (LOCAL.GET some_recordY)))
								(LOCAL.DECL <int> $12)
								(LOCAL.SET $12 (RECORD.GET @a (LOCAL.GET $11)))
								${return_setter('(LOCAL.GET $12)')}
						`.trim())}
						${maybe_access_output(7, 'some_recordX', 13, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <record> $14)
								(LOCAL.SET $14 (MAYBE.UNWRAP (LOCAL.GET some_recordX)))
								${optional_access_output(10, 'RECORD', '$14', '@b', 'int', 15, (ret_val) => return_setter(ret_val))}
						`.trim())}
						${maybe_access_output(13, 'some_recordY', 17, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <record> $18)
								(LOCAL.SET $18 (MAYBE.UNWRAP (LOCAL.GET some_recordY)))
								${optional_access_output(16, 'RECORD', '$18', '@b', 'int', 19, (ret_val) => return_setter(ret_val))}
						`.trim())}
						(ENDPROGRAM)
				`.trim());
			});
			test.test('List access.', () => {
				assert.strictEqual(setupScript(`{
					val mut my_list: [int] = [41, 42];
					my_list?.[2];
				}`, {codegen: false}).builder.print(), xjs.String.dedent`
					"block-0":
						(LOCAL.DECL <List> my_list)
						(LOCAL.SET my_list (LIST.NEW (INT.CONST 41) (INT.CONST 42)))
						${maybe_access_output(1, 'my_list', 0, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <int> $1)
								(LOCAL.SET $1 (LIST.GET (LOCAL.GET my_list) (INT.CONST 2)))
								${return_setter('(LOCAL.GET $1)')}
						`.trim())}
						(ENDPROGRAM)
				`.trim());
			});
			test.test('Dict access.', () => {
				assert.strictEqual(setupScript(`{
					val mut my_dict: [:int] = [a= 41, c= 42];
					my_dict?.[@b];
				}`, {codegen: false}).builder.print(), xjs.String.dedent`
					"block-0":
						(LOCAL.DECL <Dict> my_dict)
						(LOCAL.SET my_dict (DICT.NEW @a->(INT.CONST 41) @c->(INT.CONST 42)))
						${maybe_access_output(1, 'my_dict', 0, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <int> $1)
								(LOCAL.SET $1 (DICT.GET (LOCAL.GET my_dict) (SYM.CONST @b)))
								${return_setter('(LOCAL.GET $1)')}
						`.trim())}
						(ENDPROGRAM)
				`.trim());
			});
			test.test('Map access.', () => {
				assert.strictEqual(setupScript(`{
					val mut accessor: int = 22;
					{21 -> 41, 22 -> 42, 23 -> 43}?.[accessor];
				}`, {codegen: false}).builder.print(), xjs.String.dedent`
					"block-0":
						(LOCAL.DECL <int> accessor)
						(LOCAL.SET accessor (INT.CONST 22))
						(LOCAL.DECL <Map> $0)
						(LOCAL.SET $0 (MAP.NEW (INT.CONST 21)->(INT.CONST 41) (INT.CONST 22)->(INT.CONST 42) (INT.CONST 23)->(INT.CONST 43)))
						${maybe_access_output(1, '$0', 1, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <int> $2)
								(LOCAL.SET $2 (MAP.GET (LOCAL.GET $0) (LOCAL.GET accessor)))
								${return_setter('(LOCAL.GET $2)')}
						`.trim())}
						(ENDPROGRAM)
				`.trim());
			});
			test.test('short-circuits evaluation of dynamic accessor.', () => {
				assert.strictEqual(setupScript(`{
					val mut my_tup?:  (int, bool);
					val mut my_rec?:  (a: int);
					val mut my_list?: [int];
					val mut my_dict?: [:int];
					val mut my_map?:  {int -> int};
					my_tup?.1;
					my_rec?.a;
					my_list?.[2 * 2 - 3];
					my_dict?.[@b && @a];
					my_map?.[5 + 3 * 2];
				}`, {codegen: false}).builder.print(), xjs.String.dedent`
					"block-0":
						(LOCAL.DECL <Maybe> my_tup)
						(LOCAL.SET my_tup (MAYBE.NEW))
						(LOCAL.DECL <Maybe> my_rec)
						(LOCAL.SET my_rec (MAYBE.NEW))
						(LOCAL.DECL <Maybe> my_list)
						(LOCAL.SET my_list (MAYBE.NEW))
						(LOCAL.DECL <Maybe> my_dict)
						(LOCAL.SET my_dict (MAYBE.NEW))
						(LOCAL.DECL <Maybe> my_map)
						(LOCAL.SET my_map (MAYBE.NEW))
						${maybe_access_output(1, 'my_tup', 0, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <tuple> $1)
								(LOCAL.SET $1 (MAYBE.UNWRAP (LOCAL.GET my_tup)))
								(LOCAL.DECL <bool> $2)
								(LOCAL.SET $2 (TUPLE.GET 1 (LOCAL.GET $1)))
								${return_setter('(LOCAL.GET $2)')}
						`.trim())}
						${maybe_access_output(4, 'my_rec', 3, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <record> $4)
								(LOCAL.SET $4 (MAYBE.UNWRAP (LOCAL.GET my_rec)))
								(LOCAL.DECL <int> $5)
								(LOCAL.SET $5 (RECORD.GET @a (LOCAL.GET $4)))
								${return_setter('(LOCAL.GET $5)')}
						`.trim())}
						${maybe_access_output(7, 'my_list', 6, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <List> $7)
								(LOCAL.SET $7 (MAYBE.UNWRAP (LOCAL.GET my_list)))
								(LOCAL.DECL <int> $8)
								(LOCAL.SET $8 (INT.MUL (INT.CONST 2) (INT.CONST 2)))
								(LOCAL.DECL <int> $9)
								(LOCAL.SET $9 (INT.SUB (LOCAL.GET $8) (INT.CONST 3)))
								(LOCAL.DECL <Maybe> $10)
								(LOCAL.SET $10 (LIST.GET (LOCAL.GET $7) (LOCAL.GET $9)))
								${return_setter('(LOCAL.GET $10)')}
						`.trim())}
						${maybe_access_output(10, 'my_dict', 11, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <Dict> $12)
								(LOCAL.SET $12 (MAYBE.UNWRAP (LOCAL.GET my_dict)))
								(LOCAL.DECL <sym> $13)
								(GOTO.IF (BOOL.FROM (SYM.CONST @b)) "block-13" "block-14")
							"block-13":
								(LOCAL.SET $13 (SYM.CONST @a))
								(GOTO "block-15")
							"block-14":
								(LOCAL.SET $13 (SYM.CONST @b))
								(GOTO "block-15")
							"block-15":
								(LOCAL.DECL <Maybe> $14)
								(LOCAL.SET $14 (DICT.GET (LOCAL.GET $12) (LOCAL.GET $13)))
								${return_setter('(LOCAL.GET $14)')}
						`.trim())}
						${maybe_access_output(16, 'my_map', 15, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <Map> $16)
								(LOCAL.SET $16 (MAYBE.UNWRAP (LOCAL.GET my_map)))
								(LOCAL.DECL <int> $17)
								(LOCAL.SET $17 (INT.MUL (INT.CONST 3) (INT.CONST 2)))
								(LOCAL.DECL <int> $18)
								(LOCAL.SET $18 (INT.ADD (INT.CONST 5) (LOCAL.GET $17)))
								(LOCAL.DECL <Maybe> $19)
								(LOCAL.SET $19 (MAP.GET (LOCAL.GET $16) (LOCAL.GET $18)))
								${return_setter('(LOCAL.GET $19)')}
						`.trim())}
						(ENDPROGRAM)
				`.trim());
			});
		});
		test.suite('access kind: result access (`a!.‹b›`).', () => {
			/** Output for accessing a property of a Result’s value using result-access. */
			function result_access_output(
				block_n:      number,
				base_name:    string,
				return_n:     number,
				return_setup: (return_setter: (value?: string) => string) => string,
			): string {
				const block_then:  string = `block-${block_n}`;
				const block_else:  string = `block-${block_n + 1}`;
				const block_endif: string = `block-${block_n + 2}`;
				const return_name: string = `$${return_n}`;
				const excp_name:   string = `$${return_n + 1}`;
				return xjs.String.dedent`
					${''}
						(LOCAL.DECL <Result> ${return_name})
						(GOTO.IF (FAIL.IS (LOCAL.GET ${base_name})) "${block_then}" "${block_else}")
					"${block_then}":
						(LOCAL.DECL <Exception> ${excp_name})
						(LOCAL.SET ${excp_name} (RESULT.EXTRACT (LOCAL.GET ${base_name})))
						(LOCAL.SET ${return_name} (RESULT.NEW nil (LOCAL.GET ${excp_name})))
						(GOTO "${block_endif}")
					"${block_else}":
						${return_setup((ret_val) => `(LOCAL.SET ${return_name} (RESULT.NEW ${ret_val} nil))`)}
						(GOTO "${block_endif}")
					"${block_endif}":
						(DROP (LOCAL.GET ${return_name}))
				`.trim();
			}
			test.test('tuple access.', () => {
				assert.strictEqual(setupScript(`{
					type T = (int, int, ?:int);
					val ok_tupleA: T! = Ok.<T>((41 + 1, 42 / 2, 43 ^ 3));
					val ok_tupleB: T! = Ok.<T>((41 + 1, 42 / 2));
					ok_tupleA!.1;
					ok_tupleB!.1;
					ok_tupleA!.2;
					ok_tupleB!.2;
				}`, {codegen: false}).builder.print(), xjs.String.dedent`
					"block-0":
						(LOCAL.DECL <int> $0)
						(LOCAL.SET $0 (INT.ADD (INT.CONST 41) (INT.CONST 1)))
						(LOCAL.DECL <int> $1)
						(LOCAL.SET $1 (INT.DIV (INT.CONST 42) (INT.CONST 2)))
						(LOCAL.DECL <int> $2)
						(LOCAL.SET $2 (INT.EXP (INT.CONST 43) (INT.CONST 3)))
						(LOCAL.DECL <tuple> $3)
						(LOCAL.SET $3 (TUPLE.NEW (LOCAL.GET $0) (LOCAL.GET $1) (LOCAL.GET $2)))
						(LOCAL.DECL <Result> ok_tupleA)
						(LOCAL.SET ok_tupleA (RESULT.NEW (LOCAL.GET $3) nil))
						(LOCAL.DECL <int> $4)
						(LOCAL.SET $4 (INT.ADD (INT.CONST 41) (INT.CONST 1)))
						(LOCAL.DECL <int> $5)
						(LOCAL.SET $5 (INT.DIV (INT.CONST 42) (INT.CONST 2)))
						(LOCAL.DECL <tuple> $6)
						(LOCAL.SET $6 (TUPLE.NEW (LOCAL.GET $4) (LOCAL.GET $5)))
						(LOCAL.DECL <Result> ok_tupleB)
						(LOCAL.SET ok_tupleB (RESULT.NEW (LOCAL.GET $6) nil))
						${result_access_output(1, 'ok_tupleA', 7, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <tuple> $9)
								(LOCAL.SET $9 (RESULT.UNWRAP (LOCAL.GET ok_tupleA)))
								(LOCAL.DECL <int> $10)
								(LOCAL.SET $10 (TUPLE.GET 1 (LOCAL.GET $9)))
								${return_setter('(LOCAL.GET $10)')}
						`.trim())}
						${result_access_output(4, 'ok_tupleB', 11, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <tuple> $13)
								(LOCAL.SET $13 (RESULT.UNWRAP (LOCAL.GET ok_tupleB)))
								(LOCAL.DECL <int> $14)
								(LOCAL.SET $14 (TUPLE.GET 1 (LOCAL.GET $13)))
								${return_setter('(LOCAL.GET $14)')}
						`.trim())}
						${result_access_output(7, 'ok_tupleA', 15, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <tuple> $17)
								(LOCAL.SET $17 (RESULT.UNWRAP (LOCAL.GET ok_tupleA)))
								${optional_access_output(10, 'TUPLE', '$17', '2', 'int', 18, (ret_val) => return_setter(ret_val))}
						`.trim())}
						${result_access_output(13, 'ok_tupleB', 20, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <tuple> $22)
								(LOCAL.SET $22 (RESULT.UNWRAP (LOCAL.GET ok_tupleB)))
								${optional_access_output(16, 'TUPLE', '$22', '2', 'int', 23, (ret_val) => return_setter(ret_val))}
						`.trim())}
						(ENDPROGRAM)
				`.trim());
			});
			test.test('record access.', () => {
				assert.strictEqual(setupScript(`{
					type R = (a: int, b?: int, c: int);
					val ok_recordX: R! = Ok.<R>((a= 41 + 1, c= 42 / 2, b= 43 ^ 3));
					val ok_recordY: R! = Ok.<R>((a= 41 + 1, c= 42 / 2));
					ok_recordX!.a;
					ok_recordY!.a;
					ok_recordX!.b;
					ok_recordY!.b;
				}`, {codegen: false}).builder.print(), xjs.String.dedent`
					"block-0":
						(LOCAL.DECL <int> $0)
						(LOCAL.SET $0 (INT.ADD (INT.CONST 41) (INT.CONST 1)))
						(LOCAL.DECL <int> $1)
						(LOCAL.SET $1 (INT.DIV (INT.CONST 42) (INT.CONST 2)))
						(LOCAL.DECL <int> $2)
						(LOCAL.SET $2 (INT.EXP (INT.CONST 43) (INT.CONST 3)))
						(LOCAL.DECL <record> $3)
						(LOCAL.SET $3 (RECORD.NEW @a->(LOCAL.GET $0) @c->(LOCAL.GET $1) @b->(LOCAL.GET $2)))
						(LOCAL.DECL <Result> ok_recordX)
						(LOCAL.SET ok_recordX (RESULT.NEW (LOCAL.GET $3) nil))
						(LOCAL.DECL <int> $4)
						(LOCAL.SET $4 (INT.ADD (INT.CONST 41) (INT.CONST 1)))
						(LOCAL.DECL <int> $5)
						(LOCAL.SET $5 (INT.DIV (INT.CONST 42) (INT.CONST 2)))
						(LOCAL.DECL <record> $6)
						(LOCAL.SET $6 (RECORD.NEW @a->(LOCAL.GET $4) @c->(LOCAL.GET $5)))
						(LOCAL.DECL <Result> ok_recordY)
						(LOCAL.SET ok_recordY (RESULT.NEW (LOCAL.GET $6) nil))
						${result_access_output(1, 'ok_recordX', 7, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <record> $9)
								(LOCAL.SET $9 (RESULT.UNWRAP (LOCAL.GET ok_recordX)))
								(LOCAL.DECL <int> $10)
								(LOCAL.SET $10 (RECORD.GET @a (LOCAL.GET $9)))
								${return_setter('(LOCAL.GET $10)')}
						`.trim())}
						${result_access_output(4, 'ok_recordY', 11, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <record> $13)
								(LOCAL.SET $13 (RESULT.UNWRAP (LOCAL.GET ok_recordY)))
								(LOCAL.DECL <int> $14)
								(LOCAL.SET $14 (RECORD.GET @a (LOCAL.GET $13)))
								${return_setter('(LOCAL.GET $14)')}
						`.trim())}
						${result_access_output(7, 'ok_recordX', 15, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <record> $17)
								(LOCAL.SET $17 (RESULT.UNWRAP (LOCAL.GET ok_recordX)))
								${optional_access_output(10, 'RECORD', '$17', '@b', 'int', 18, (ret_val) => return_setter(ret_val))}
						`.trim())}
						${result_access_output(13, 'ok_recordY', 20, (return_setter) => xjs.String.dedent`
							${''}
								(LOCAL.DECL <record> $22)
								(LOCAL.SET $22 (RESULT.UNWRAP (LOCAL.GET ok_recordY)))
								${optional_access_output(16, 'RECORD', '$22', '@b', 'int', 23, (ret_val) => return_setter(ret_val))}
						`.trim())}
						(ENDPROGRAM)
				`.trim());
			});
		});
	});


	test.suite('Call', () => {
		new Map<string, string>([
			['Boolean', xjs.String.dedent`
				"block-0":
					(DROP (BOOL.FROM (NULL.CONST null)))
					(DROP (BOOL.FROM (BOOL.CONST false)))
					(DROP (BOOL.FROM (BOOL.CONST true)))
					(DROP (BOOL.FROM (SYM.CONST @hello)))
					(DROP (BOOL.FROM (INT.CONST 0)))
					(DROP (BOOL.FROM (INT.CONST -42)))
					(DROP (BOOL.FROM (NAT.CONST +0)))
					(DROP (BOOL.FROM (NAT.CONST +42)))
					(DROP (BOOL.FROM (FLOAT.CONST 0.0)))
					(DROP (BOOL.FROM (FLOAT.CONST 4.2)))
					(DROP (BOOL.FROM (STR.CONST "hello")))
					(ENDPROGRAM)
			`],
			['Integer', xjs.String.dedent`
				"block-0":
					(DROP (INT.FROM (INT.CONST -42)))
					(DROP (INT.FROM (NAT.CONST +42)))
					(DROP (INT.FROM (FLOAT.CONST 4.2)))
					(ENDPROGRAM)
			`],
			['Natural', xjs.String.dedent`
				"block-0":
					(DROP (NAT.FROM (INT.CONST -42)))
					(DROP (NAT.FROM (NAT.CONST +42)))
					(DROP (NAT.FROM (FLOAT.CONST 4.2)))
					(ENDPROGRAM)
			`],
			['Float', xjs.String.dedent`
				"block-0":
					(DROP (FLOAT.FROM (INT.CONST -42)))
					(DROP (FLOAT.FROM (NAT.CONST +42)))
					(DROP (FLOAT.FROM (FLOAT.CONST 4.2)))
					(ENDPROGRAM)
			`],
			['String', xjs.String.dedent`
				"block-0":
					(DROP (STR.FROM (NULL.CONST null)))
					(DROP (STR.FROM (BOOL.CONST true)))
					(DROP (STR.FROM (INT.CONST -42)))
					(DROP (STR.FROM (NAT.CONST +42)))
					(DROP (STR.FROM (FLOAT.CONST 4.2)))
					(DROP (STR.FROM (STR.CONST "hello")))
					(LOCAL.DECL <tuple> $0)
					(LOCAL.SET $0 (TUPLE.NEW))
					(DROP (STR.FROM (LOCAL.GET $0)))
					(LOCAL.DECL <record> $1)
					(LOCAL.SET $1 (RECORD.NEW @a->(INT.CONST 1)))
					(DROP (STR.FROM (LOCAL.GET $1)))
					(LOCAL.DECL <List> $2)
					(LOCAL.SET $2 (LIST.NEW))
					(DROP (STR.FROM (LOCAL.GET $2)))
					(LOCAL.DECL <Dict> $3)
					(LOCAL.SET $3 (DICT.NEW @a->(INT.CONST 1)))
					(DROP (STR.FROM (LOCAL.GET $3)))
					(LOCAL.DECL <Set> $4)
					(LOCAL.SET $4 (SET.NEW))
					(DROP (STR.FROM (LOCAL.GET $4)))
					(LOCAL.DECL <Map> $5)
					(LOCAL.SET $5 (MAP.NEW (STR.CONST "a")->(INT.CONST 1)))
					(DROP (STR.FROM (LOCAL.GET $5)))
					(ENDPROGRAM)
			`],
			['List', xjs.String.dedent`
				"block-0":
					(DROP (LIST.NEW))
					(LOCAL.DECL <List> $0)
					(LOCAL.SET $0 (LIST.NEW))
					(LOCAL.DECL <tuple> $1)
					(LOCAL.SET $1 (TUPLE.NEW))
					(LIST.COPY (LOCAL.GET $0) (LOCAL.GET $1))
					(DROP (LOCAL.GET $0))
					(LOCAL.DECL <List> $2)
					(LOCAL.SET $2 (LIST.NEW))
					(LOCAL.DECL <List> $3)
					(LOCAL.SET $3 (LIST.NEW))
					(LIST.COPY (LOCAL.GET $2) (LOCAL.GET $3))
					(DROP (LOCAL.GET $2))
					(LOCAL.DECL <List> $4)
					(LOCAL.SET $4 (LIST.NEW))
					(LOCAL.DECL <List> $5)
					(LOCAL.SET $5 (LIST.NEW))
					(LIST.COPY (LOCAL.GET $4) (LOCAL.GET $5))
					(DROP (LOCAL.GET $4))
					(LOCAL.DECL <List> $6)
					(LOCAL.SET $6 (LIST.NEW))
					(LOCAL.DECL <Set> $7)
					(LOCAL.SET $7 (SET.NEW))
					(LIST.COPY (LOCAL.GET $6) (LOCAL.GET $7))
					(DROP (LOCAL.GET $6))
					(LOCAL.DECL <List> $8)
					(LOCAL.SET $8 (LIST.NEW))
					(LOCAL.DECL <Set> $9)
					(LOCAL.SET $9 (SET.NEW))
					(LIST.COPY (LOCAL.GET $8) (LOCAL.GET $9))
					(DROP (LOCAL.GET $8))
					(LOCAL.DECL <List> $10)
					(LOCAL.SET $10 (LIST.NEW))
					(LOCAL.DECL <tuple> $11)
					(LOCAL.SET $11 (TUPLE.NEW (INT.CONST 1) (INT.CONST 2) (INT.CONST 3)))
					(LIST.COPY (LOCAL.GET $10) (LOCAL.GET $11))
					(DROP (LOCAL.GET $10))
					(LOCAL.DECL <List> $12)
					(LOCAL.SET $12 (LIST.NEW))
					(LOCAL.DECL <List> $13)
					(LOCAL.SET $13 (LIST.NEW))
					(LOCAL.DECL <tuple> $14)
					(LOCAL.SET $14 (TUPLE.NEW (INT.CONST 1) (INT.CONST 2) (INT.CONST 3)))
					(LIST.COPY (LOCAL.GET $13) (LOCAL.GET $14))
					(LIST.COPY (LOCAL.GET $12) (LOCAL.GET $13))
					(DROP (LOCAL.GET $12))
					(LOCAL.DECL <List> $15)
					(LOCAL.SET $15 (LIST.NEW))
					(LOCAL.DECL <List> $16)
					(LOCAL.SET $16 (LIST.NEW (INT.CONST 1) (INT.CONST 2) (INT.CONST 3)))
					(LIST.COPY (LOCAL.GET $15) (LOCAL.GET $16))
					(DROP (LOCAL.GET $15))
					(LOCAL.DECL <List> $17)
					(LOCAL.SET $17 (LIST.NEW))
					(LOCAL.DECL <Set> $18)
					(LOCAL.SET $18 (SET.NEW))
					(LOCAL.DECL <tuple> $19)
					(LOCAL.SET $19 (TUPLE.NEW (INT.CONST 1) (INT.CONST 2) (INT.CONST 3)))
					(SET.COPY (LOCAL.GET $18) (LOCAL.GET $19))
					(LIST.COPY (LOCAL.GET $17) (LOCAL.GET $18))
					(DROP (LOCAL.GET $17))
					(LOCAL.DECL <List> $20)
					(LOCAL.SET $20 (LIST.NEW))
					(LOCAL.DECL <Set> $21)
					(LOCAL.SET $21 (SET.NEW (INT.CONST 1) (INT.CONST 2) (INT.CONST 3)))
					(LIST.COPY (LOCAL.GET $20) (LOCAL.GET $21))
					(DROP (LOCAL.GET $20))
					(ENDPROGRAM)
			`],
			['Dict', xjs.String.dedent`
				"block-0":
					(DROP (DICT.NEW))
					(LOCAL.DECL <Dict> $0)
					(LOCAL.SET $0 (DICT.NEW))
					(LOCAL.DECL <tuple> $1)
					(LOCAL.SET $1 (TUPLE.NEW))
					(DICT.COPY (LOCAL.GET $0) (LOCAL.GET $1))
					(DROP (LOCAL.GET $0))
					(LOCAL.DECL <Dict> $2)
					(LOCAL.SET $2 (DICT.NEW))
					(LOCAL.DECL <List> $3)
					(LOCAL.SET $3 (LIST.NEW))
					(DICT.COPY (LOCAL.GET $2) (LOCAL.GET $3))
					(DROP (LOCAL.GET $2))
					(LOCAL.DECL <Dict> $4)
					(LOCAL.SET $4 (DICT.NEW))
					(LOCAL.DECL <List> $5)
					(LOCAL.SET $5 (LIST.NEW))
					(DICT.COPY (LOCAL.GET $4) (LOCAL.GET $5))
					(DROP (LOCAL.GET $4))
					(LOCAL.DECL <Dict> $6)
					(LOCAL.SET $6 (DICT.NEW))
					(LOCAL.DECL <Dict> $7)
					(LOCAL.SET $7 (DICT.NEW))
					(DICT.COPY (LOCAL.GET $6) (LOCAL.GET $7))
					(DROP (LOCAL.GET $6))
					(LOCAL.DECL <Dict> $8)
					(LOCAL.SET $8 (DICT.NEW))
					(LOCAL.DECL <Set> $9)
					(LOCAL.SET $9 (SET.NEW))
					(DICT.COPY (LOCAL.GET $8) (LOCAL.GET $9))
					(DROP (LOCAL.GET $8))
					(LOCAL.DECL <Dict> $10)
					(LOCAL.SET $10 (DICT.NEW))
					(LOCAL.DECL <Set> $11)
					(LOCAL.SET $11 (SET.NEW))
					(DICT.COPY (LOCAL.GET $10) (LOCAL.GET $11))
					(DROP (LOCAL.GET $10))
					(LOCAL.DECL <Dict> $12)
					(LOCAL.SET $12 (DICT.NEW))
					(LOCAL.DECL <Map> $13)
					(LOCAL.SET $13 (MAP.NEW))
					(DICT.COPY (LOCAL.GET $12) (LOCAL.GET $13))
					(DROP (LOCAL.GET $12))
					(LOCAL.DECL <Dict> $14)
					(LOCAL.SET $14 (DICT.NEW))
					(LOCAL.DECL <tuple> $15)
					(LOCAL.SET $15 (TUPLE.NEW (SYM.CONST @a) (INT.CONST 1)))
					(LOCAL.DECL <tuple> $16)
					(LOCAL.SET $16 (TUPLE.NEW (SYM.CONST @b) (INT.CONST 2)))
					(LOCAL.DECL <tuple> $17)
					(LOCAL.SET $17 (TUPLE.NEW (SYM.CONST @c) (INT.CONST 3)))
					(LOCAL.DECL <tuple> $18)
					(LOCAL.SET $18 (TUPLE.NEW (LOCAL.GET $15) (LOCAL.GET $16) (LOCAL.GET $17)))
					(DICT.COPY (LOCAL.GET $14) (LOCAL.GET $18))
					(DROP (LOCAL.GET $14))
					(LOCAL.DECL <Dict> $19)
					(LOCAL.SET $19 (DICT.NEW))
					(LOCAL.DECL <record> $20)
					(LOCAL.SET $20 (RECORD.NEW @a->(INT.CONST 1) @b->(INT.CONST 2) @c->(INT.CONST 3)))
					(DICT.COPY (LOCAL.GET $19) (LOCAL.GET $20))
					(DROP (LOCAL.GET $19))
					(LOCAL.DECL <Dict> $21)
					(LOCAL.SET $21 (DICT.NEW))
					(LOCAL.DECL <List> $22)
					(LOCAL.SET $22 (LIST.NEW))
					(LOCAL.DECL <tuple> $23)
					(LOCAL.SET $23 (TUPLE.NEW (SYM.CONST @a) (INT.CONST 1)))
					(LOCAL.DECL <tuple> $24)
					(LOCAL.SET $24 (TUPLE.NEW (SYM.CONST @b) (INT.CONST 2)))
					(LOCAL.DECL <tuple> $25)
					(LOCAL.SET $25 (TUPLE.NEW (SYM.CONST @c) (INT.CONST 3)))
					(LOCAL.DECL <tuple> $26)
					(LOCAL.SET $26 (TUPLE.NEW (LOCAL.GET $23) (LOCAL.GET $24) (LOCAL.GET $25)))
					(LIST.COPY (LOCAL.GET $22) (LOCAL.GET $26))
					(DICT.COPY (LOCAL.GET $21) (LOCAL.GET $22))
					(DROP (LOCAL.GET $21))
					(LOCAL.DECL <Dict> $27)
					(LOCAL.SET $27 (DICT.NEW))
					(LOCAL.DECL <tuple> $28)
					(LOCAL.SET $28 (TUPLE.NEW (SYM.CONST @a) (INT.CONST 1)))
					(LOCAL.DECL <tuple> $29)
					(LOCAL.SET $29 (TUPLE.NEW (SYM.CONST @b) (INT.CONST 2)))
					(LOCAL.DECL <tuple> $30)
					(LOCAL.SET $30 (TUPLE.NEW (SYM.CONST @c) (INT.CONST 3)))
					(LOCAL.DECL <List> $31)
					(LOCAL.SET $31 (LIST.NEW (LOCAL.GET $28) (LOCAL.GET $29) (LOCAL.GET $30)))
					(DICT.COPY (LOCAL.GET $27) (LOCAL.GET $31))
					(DROP (LOCAL.GET $27))
					(LOCAL.DECL <Dict> $32)
					(LOCAL.SET $32 (DICT.NEW))
					(LOCAL.DECL <Dict> $33)
					(LOCAL.SET $33 (DICT.NEW))
					(LOCAL.DECL <record> $34)
					(LOCAL.SET $34 (RECORD.NEW @a->(INT.CONST 1) @b->(INT.CONST 2) @c->(INT.CONST 3)))
					(DICT.COPY (LOCAL.GET $33) (LOCAL.GET $34))
					(DICT.COPY (LOCAL.GET $32) (LOCAL.GET $33))
					(DROP (LOCAL.GET $32))
					(LOCAL.DECL <Dict> $35)
					(LOCAL.SET $35 (DICT.NEW))
					(LOCAL.DECL <Dict> $36)
					(LOCAL.SET $36 (DICT.NEW @a->(INT.CONST 1) @b->(INT.CONST 2) @c->(INT.CONST 3)))
					(DICT.COPY (LOCAL.GET $35) (LOCAL.GET $36))
					(DROP (LOCAL.GET $35))
					(LOCAL.DECL <Dict> $37)
					(LOCAL.SET $37 (DICT.NEW))
					(LOCAL.DECL <Set> $38)
					(LOCAL.SET $38 (SET.NEW))
					(LOCAL.DECL <tuple> $39)
					(LOCAL.SET $39 (TUPLE.NEW (SYM.CONST @a) (INT.CONST 1)))
					(LOCAL.DECL <tuple> $40)
					(LOCAL.SET $40 (TUPLE.NEW (SYM.CONST @b) (INT.CONST 2)))
					(LOCAL.DECL <tuple> $41)
					(LOCAL.SET $41 (TUPLE.NEW (SYM.CONST @c) (INT.CONST 3)))
					(LOCAL.DECL <tuple> $42)
					(LOCAL.SET $42 (TUPLE.NEW (LOCAL.GET $39) (LOCAL.GET $40) (LOCAL.GET $41)))
					(SET.COPY (LOCAL.GET $38) (LOCAL.GET $42))
					(DICT.COPY (LOCAL.GET $37) (LOCAL.GET $38))
					(DROP (LOCAL.GET $37))
					(LOCAL.DECL <Dict> $43)
					(LOCAL.SET $43 (DICT.NEW))
					(LOCAL.DECL <tuple> $44)
					(LOCAL.SET $44 (TUPLE.NEW (SYM.CONST @a) (INT.CONST 1)))
					(LOCAL.DECL <tuple> $45)
					(LOCAL.SET $45 (TUPLE.NEW (SYM.CONST @b) (INT.CONST 2)))
					(LOCAL.DECL <tuple> $46)
					(LOCAL.SET $46 (TUPLE.NEW (SYM.CONST @c) (INT.CONST 3)))
					(LOCAL.DECL <Set> $47)
					(LOCAL.SET $47 (SET.NEW (LOCAL.GET $44) (LOCAL.GET $45) (LOCAL.GET $46)))
					(DICT.COPY (LOCAL.GET $43) (LOCAL.GET $47))
					(DROP (LOCAL.GET $43))
					(LOCAL.DECL <Dict> $48)
					(LOCAL.SET $48 (DICT.NEW))
					(LOCAL.DECL <Map> $49)
					(LOCAL.SET $49 (MAP.NEW))
					(LOCAL.DECL <tuple> $50)
					(LOCAL.SET $50 (TUPLE.NEW (SYM.CONST @a) (INT.CONST 1)))
					(LOCAL.DECL <tuple> $51)
					(LOCAL.SET $51 (TUPLE.NEW (SYM.CONST @b) (INT.CONST 2)))
					(LOCAL.DECL <tuple> $52)
					(LOCAL.SET $52 (TUPLE.NEW (SYM.CONST @c) (INT.CONST 3)))
					(LOCAL.DECL <tuple> $53)
					(LOCAL.SET $53 (TUPLE.NEW (LOCAL.GET $50) (LOCAL.GET $51) (LOCAL.GET $52)))
					(MAP.COPY (LOCAL.GET $49) (LOCAL.GET $53))
					(DICT.COPY (LOCAL.GET $48) (LOCAL.GET $49))
					(DROP (LOCAL.GET $48))
					(LOCAL.DECL <Dict> $54)
					(LOCAL.SET $54 (DICT.NEW))
					(LOCAL.DECL <Map> $55)
					(LOCAL.SET $55 (MAP.NEW (SYM.CONST @a)->(INT.CONST 1) (SYM.CONST @b)->(INT.CONST 2) (SYM.CONST @c)->(INT.CONST 3)))
					(DICT.COPY (LOCAL.GET $54) (LOCAL.GET $55))
					(DROP (LOCAL.GET $54))
					(ENDPROGRAM)
			`],
			['Set', xjs.String.dedent`
				"block-0":
					(DROP (SET.NEW))
					(LOCAL.DECL <Set> $0)
					(LOCAL.SET $0 (SET.NEW))
					(LOCAL.DECL <tuple> $1)
					(LOCAL.SET $1 (TUPLE.NEW))
					(SET.COPY (LOCAL.GET $0) (LOCAL.GET $1))
					(DROP (LOCAL.GET $0))
					(LOCAL.DECL <Set> $2)
					(LOCAL.SET $2 (SET.NEW))
					(LOCAL.DECL <List> $3)
					(LOCAL.SET $3 (LIST.NEW))
					(SET.COPY (LOCAL.GET $2) (LOCAL.GET $3))
					(DROP (LOCAL.GET $2))
					(LOCAL.DECL <Set> $4)
					(LOCAL.SET $4 (SET.NEW))
					(LOCAL.DECL <List> $5)
					(LOCAL.SET $5 (LIST.NEW))
					(SET.COPY (LOCAL.GET $4) (LOCAL.GET $5))
					(DROP (LOCAL.GET $4))
					(LOCAL.DECL <Set> $6)
					(LOCAL.SET $6 (SET.NEW))
					(LOCAL.DECL <Set> $7)
					(LOCAL.SET $7 (SET.NEW))
					(SET.COPY (LOCAL.GET $6) (LOCAL.GET $7))
					(DROP (LOCAL.GET $6))
					(LOCAL.DECL <Set> $8)
					(LOCAL.SET $8 (SET.NEW))
					(LOCAL.DECL <Set> $9)
					(LOCAL.SET $9 (SET.NEW))
					(SET.COPY (LOCAL.GET $8) (LOCAL.GET $9))
					(DROP (LOCAL.GET $8))
					(LOCAL.DECL <Set> $10)
					(LOCAL.SET $10 (SET.NEW))
					(LOCAL.DECL <tuple> $11)
					(LOCAL.SET $11 (TUPLE.NEW (INT.CONST 1) (INT.CONST 2) (INT.CONST 3)))
					(SET.COPY (LOCAL.GET $10) (LOCAL.GET $11))
					(DROP (LOCAL.GET $10))
					(LOCAL.DECL <Set> $12)
					(LOCAL.SET $12 (SET.NEW))
					(LOCAL.DECL <List> $13)
					(LOCAL.SET $13 (LIST.NEW))
					(LOCAL.DECL <tuple> $14)
					(LOCAL.SET $14 (TUPLE.NEW (INT.CONST 1) (INT.CONST 2) (INT.CONST 3)))
					(LIST.COPY (LOCAL.GET $13) (LOCAL.GET $14))
					(SET.COPY (LOCAL.GET $12) (LOCAL.GET $13))
					(DROP (LOCAL.GET $12))
					(LOCAL.DECL <Set> $15)
					(LOCAL.SET $15 (SET.NEW))
					(LOCAL.DECL <List> $16)
					(LOCAL.SET $16 (LIST.NEW (INT.CONST 1) (INT.CONST 2) (INT.CONST 3)))
					(SET.COPY (LOCAL.GET $15) (LOCAL.GET $16))
					(DROP (LOCAL.GET $15))
					(LOCAL.DECL <Set> $17)
					(LOCAL.SET $17 (SET.NEW))
					(LOCAL.DECL <Set> $18)
					(LOCAL.SET $18 (SET.NEW))
					(LOCAL.DECL <tuple> $19)
					(LOCAL.SET $19 (TUPLE.NEW (INT.CONST 1) (INT.CONST 2) (INT.CONST 3)))
					(SET.COPY (LOCAL.GET $18) (LOCAL.GET $19))
					(SET.COPY (LOCAL.GET $17) (LOCAL.GET $18))
					(DROP (LOCAL.GET $17))
					(LOCAL.DECL <Set> $20)
					(LOCAL.SET $20 (SET.NEW))
					(LOCAL.DECL <Set> $21)
					(LOCAL.SET $21 (SET.NEW (INT.CONST 1) (INT.CONST 2) (INT.CONST 3)))
					(SET.COPY (LOCAL.GET $20) (LOCAL.GET $21))
					(DROP (LOCAL.GET $20))
					(ENDPROGRAM)
			`],
			['Map', xjs.String.dedent`
				"block-0":
					(DROP (MAP.NEW))
					(LOCAL.DECL <Map> $0)
					(LOCAL.SET $0 (MAP.NEW))
					(LOCAL.DECL <tuple> $1)
					(LOCAL.SET $1 (TUPLE.NEW))
					(MAP.COPY (LOCAL.GET $0) (LOCAL.GET $1))
					(DROP (LOCAL.GET $0))
					(LOCAL.DECL <Map> $2)
					(LOCAL.SET $2 (MAP.NEW))
					(LOCAL.DECL <List> $3)
					(LOCAL.SET $3 (LIST.NEW))
					(MAP.COPY (LOCAL.GET $2) (LOCAL.GET $3))
					(DROP (LOCAL.GET $2))
					(LOCAL.DECL <Map> $4)
					(LOCAL.SET $4 (MAP.NEW))
					(LOCAL.DECL <List> $5)
					(LOCAL.SET $5 (LIST.NEW))
					(MAP.COPY (LOCAL.GET $4) (LOCAL.GET $5))
					(DROP (LOCAL.GET $4))
					(LOCAL.DECL <Map> $6)
					(LOCAL.SET $6 (MAP.NEW))
					(LOCAL.DECL <Set> $7)
					(LOCAL.SET $7 (SET.NEW))
					(MAP.COPY (LOCAL.GET $6) (LOCAL.GET $7))
					(DROP (LOCAL.GET $6))
					(LOCAL.DECL <Map> $8)
					(LOCAL.SET $8 (MAP.NEW))
					(LOCAL.DECL <Set> $9)
					(LOCAL.SET $9 (SET.NEW))
					(MAP.COPY (LOCAL.GET $8) (LOCAL.GET $9))
					(DROP (LOCAL.GET $8))
					(LOCAL.DECL <Map> $10)
					(LOCAL.SET $10 (MAP.NEW))
					(LOCAL.DECL <Map> $11)
					(LOCAL.SET $11 (MAP.NEW))
					(MAP.COPY (LOCAL.GET $10) (LOCAL.GET $11))
					(DROP (LOCAL.GET $10))
					(LOCAL.DECL <Map> $12)
					(LOCAL.SET $12 (MAP.NEW))
					(LOCAL.DECL <tuple> $13)
					(LOCAL.SET $13 (TUPLE.NEW (INT.CONST 1) (FLOAT.CONST 0.1)))
					(LOCAL.DECL <tuple> $14)
					(LOCAL.SET $14 (TUPLE.NEW (INT.CONST 2) (FLOAT.CONST 0.2)))
					(LOCAL.DECL <tuple> $15)
					(LOCAL.SET $15 (TUPLE.NEW (INT.CONST 3) (FLOAT.CONST 0.4)))
					(LOCAL.DECL <tuple> $16)
					(LOCAL.SET $16 (TUPLE.NEW (LOCAL.GET $13) (LOCAL.GET $14) (LOCAL.GET $15)))
					(MAP.COPY (LOCAL.GET $12) (LOCAL.GET $16))
					(DROP (LOCAL.GET $12))
					(LOCAL.DECL <Map> $17)
					(LOCAL.SET $17 (MAP.NEW))
					(LOCAL.DECL <List> $18)
					(LOCAL.SET $18 (LIST.NEW))
					(LOCAL.DECL <tuple> $19)
					(LOCAL.SET $19 (TUPLE.NEW (INT.CONST 1) (FLOAT.CONST 0.1)))
					(LOCAL.DECL <tuple> $20)
					(LOCAL.SET $20 (TUPLE.NEW (INT.CONST 2) (FLOAT.CONST 0.2)))
					(LOCAL.DECL <tuple> $21)
					(LOCAL.SET $21 (TUPLE.NEW (INT.CONST 3) (FLOAT.CONST 0.4)))
					(LOCAL.DECL <tuple> $22)
					(LOCAL.SET $22 (TUPLE.NEW (LOCAL.GET $19) (LOCAL.GET $20) (LOCAL.GET $21)))
					(LIST.COPY (LOCAL.GET $18) (LOCAL.GET $22))
					(MAP.COPY (LOCAL.GET $17) (LOCAL.GET $18))
					(DROP (LOCAL.GET $17))
					(LOCAL.DECL <Map> $23)
					(LOCAL.SET $23 (MAP.NEW))
					(LOCAL.DECL <tuple> $24)
					(LOCAL.SET $24 (TUPLE.NEW (INT.CONST 1) (FLOAT.CONST 0.1)))
					(LOCAL.DECL <tuple> $25)
					(LOCAL.SET $25 (TUPLE.NEW (INT.CONST 2) (FLOAT.CONST 0.2)))
					(LOCAL.DECL <tuple> $26)
					(LOCAL.SET $26 (TUPLE.NEW (INT.CONST 3) (FLOAT.CONST 0.4)))
					(LOCAL.DECL <List> $27)
					(LOCAL.SET $27 (LIST.NEW (LOCAL.GET $24) (LOCAL.GET $25) (LOCAL.GET $26)))
					(MAP.COPY (LOCAL.GET $23) (LOCAL.GET $27))
					(DROP (LOCAL.GET $23))
					(LOCAL.DECL <Map> $28)
					(LOCAL.SET $28 (MAP.NEW))
					(LOCAL.DECL <Set> $29)
					(LOCAL.SET $29 (SET.NEW))
					(LOCAL.DECL <tuple> $30)
					(LOCAL.SET $30 (TUPLE.NEW (INT.CONST 1) (FLOAT.CONST 0.1)))
					(LOCAL.DECL <tuple> $31)
					(LOCAL.SET $31 (TUPLE.NEW (INT.CONST 2) (FLOAT.CONST 0.2)))
					(LOCAL.DECL <tuple> $32)
					(LOCAL.SET $32 (TUPLE.NEW (INT.CONST 3) (FLOAT.CONST 0.4)))
					(LOCAL.DECL <tuple> $33)
					(LOCAL.SET $33 (TUPLE.NEW (LOCAL.GET $30) (LOCAL.GET $31) (LOCAL.GET $32)))
					(SET.COPY (LOCAL.GET $29) (LOCAL.GET $33))
					(MAP.COPY (LOCAL.GET $28) (LOCAL.GET $29))
					(DROP (LOCAL.GET $28))
					(LOCAL.DECL <Map> $34)
					(LOCAL.SET $34 (MAP.NEW))
					(LOCAL.DECL <tuple> $35)
					(LOCAL.SET $35 (TUPLE.NEW (INT.CONST 1) (FLOAT.CONST 0.1)))
					(LOCAL.DECL <tuple> $36)
					(LOCAL.SET $36 (TUPLE.NEW (INT.CONST 2) (FLOAT.CONST 0.2)))
					(LOCAL.DECL <tuple> $37)
					(LOCAL.SET $37 (TUPLE.NEW (INT.CONST 3) (FLOAT.CONST 0.4)))
					(LOCAL.DECL <Set> $38)
					(LOCAL.SET $38 (SET.NEW (LOCAL.GET $35) (LOCAL.GET $36) (LOCAL.GET $37)))
					(MAP.COPY (LOCAL.GET $34) (LOCAL.GET $38))
					(DROP (LOCAL.GET $34))
					(LOCAL.DECL <Map> $39)
					(LOCAL.SET $39 (MAP.NEW))
					(LOCAL.DECL <Map> $40)
					(LOCAL.SET $40 (MAP.NEW))
					(LOCAL.DECL <tuple> $41)
					(LOCAL.SET $41 (TUPLE.NEW (INT.CONST 1) (FLOAT.CONST 0.1)))
					(LOCAL.DECL <tuple> $42)
					(LOCAL.SET $42 (TUPLE.NEW (INT.CONST 2) (FLOAT.CONST 0.2)))
					(LOCAL.DECL <tuple> $43)
					(LOCAL.SET $43 (TUPLE.NEW (INT.CONST 3) (FLOAT.CONST 0.4)))
					(LOCAL.DECL <tuple> $44)
					(LOCAL.SET $44 (TUPLE.NEW (LOCAL.GET $41) (LOCAL.GET $42) (LOCAL.GET $43)))
					(MAP.COPY (LOCAL.GET $40) (LOCAL.GET $44))
					(MAP.COPY (LOCAL.GET $39) (LOCAL.GET $40))
					(DROP (LOCAL.GET $39))
					(LOCAL.DECL <Map> $45)
					(LOCAL.SET $45 (MAP.NEW))
					(LOCAL.DECL <Map> $46)
					(LOCAL.SET $46 (MAP.NEW (INT.CONST 1)->(FLOAT.CONST 0.1) (INT.CONST 2)->(FLOAT.CONST 0.2) (INT.CONST 3)->(FLOAT.CONST 0.4)))
					(MAP.COPY (LOCAL.GET $45) (LOCAL.GET $46))
					(DROP (LOCAL.GET $45))
					(ENDPROGRAM)
			`],
			['Exception', xjs.String.dedent`
				"block-0":
					(DROP (EXCP.NEW (STR.CONST "message")))
					(LOCAL.DECL <Exception> $0)
					(LOCAL.SET $0 (EXCP.NEW (STR.CONST "cause")))
					(DROP (EXCP.NEW (STR.CONST "message") (LOCAL.GET $0)))
					(ENDPROGRAM)
			`],
			['None', xjs.String.dedent`
				"block-0":
					(DROP (MAYBE.NEW))
					(ENDPROGRAM)
			`],
			['Some', xjs.String.dedent`
				"block-0":
					(DROP (MAYBE.NEW (INT.CONST 42)))
					(ENDPROGRAM)
			`],
			['Fail', xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <Exception> $0)
					(LOCAL.SET $0 (EXCP.NEW (STR.CONST "message")))
					(DROP (RESULT.NEW nil (LOCAL.GET $0)))
					(ENDPROGRAM)
			`],
			['Ok', xjs.String.dedent`
				"block-0":
					(DROP (RESULT.NEW (INT.CONST 42) nil))
					(ENDPROGRAM)
			`],
		]).forEach((expected, name) => {
			test.test(`\`${name}\` constructor.`, () => {
				assert.strictEqual(setupScript(`{
					${CTOR_CALLS.filter((src) => src.startsWith(name)).map((src) => `${src};`).join('\n')}
				}`, {codegen: false}).builder.print(), expected.trim());
			});
		});
		test.test('built-in function calls.', () => {
			assert.strictEqual(setupScript(FUNC_CALLS, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <List> list)
					(LOCAL.SET list (LIST.NEW (INT.CONST 1000) (INT.CONST 2000) (INT.CONST 3000)))
					(LOCAL.DECL <Dict> dict)
					(LOCAL.SET dict (DICT.NEW @a->(INT.CONST 1) @b->(INT.CONST 2) @c->(INT.CONST 3)))
					(LOCAL.DECL <Set> sett)
					(LOCAL.SET sett (SET.NEW (INT.CONST 1000) (INT.CONST 2000) (INT.CONST 3000)))
					(LOCAL.DECL <Map> map)
					(LOCAL.SET map (MAP.NEW (STR.CONST "a")->(INT.CONST 1) (STR.CONST "b")->(INT.CONST 2) (STR.CONST "c")->(INT.CONST 3)))
					(LOCAL.DECL <int> $0)
					(LOCAL.SET $0 (LIST.GET (LOCAL.GET list) (INT.CONST 0)))
					(DROP (MAYBE.NEW (LOCAL.GET $0)))
					(LOCAL.DECL <int> $1)
					(LOCAL.SET $1 (LIST.GET (LOCAL.GET list) (INT.CONST 3)))
					(DROP (MAYBE.NEW (LOCAL.GET $1)))
					(LOCAL.DECL <int> $2)
					(LOCAL.SET $2 (DICT.GET (LOCAL.GET dict) (SYM.CONST @a)))
					(DROP (MAYBE.NEW (LOCAL.GET $2)))
					(LOCAL.DECL <int> $3)
					(LOCAL.SET $3 (DICT.GET (LOCAL.GET dict) (SYM.CONST @d)))
					(DROP (MAYBE.NEW (LOCAL.GET $3)))
					(DROP (SET.GET (LOCAL.GET sett) (INT.CONST 3000)))
					(DROP (SET.GET (LOCAL.GET sett) (INT.CONST 4000)))
					(DROP (SET.GET (LOCAL.GET sett) (FLOAT.CONST 4.44)))
					(LOCAL.DECL <int> $4)
					(LOCAL.SET $4 (MAP.GET (LOCAL.GET map) (STR.CONST "a")))
					(DROP (MAYBE.NEW (LOCAL.GET $4)))
					(LOCAL.DECL <int> $5)
					(LOCAL.SET $5 (MAP.GET (LOCAL.GET map) (STR.CONST "d")))
					(DROP (MAYBE.NEW (LOCAL.GET $5)))
					(LOCAL.DECL <int> $6)
					(LOCAL.SET $6 (MAP.GET (LOCAL.GET map) (SYM.CONST @a)))
					(DROP (MAYBE.NEW (LOCAL.GET $6)))
					(LIST.SET (LOCAL.GET list) (INT.CONST 0) (INT.CONST 4000))
					(DROP (NULL.CONST null))
					(LIST.SET (LOCAL.GET list) (INT.CONST 3) (INT.CONST 5000))
					(DROP (NULL.CONST null))
					(DICT.SET (LOCAL.GET dict) (SYM.CONST @a) (INT.CONST 4))
					(DROP (NULL.CONST null))
					(DICT.SET (LOCAL.GET dict) (SYM.CONST @d) (INT.CONST 5))
					(DROP (NULL.CONST null))
					(SET.SET (LOCAL.GET sett) (INT.CONST 4000) (BOOL.CONST true))
					(DROP (NULL.CONST null))
					(SET.SET (LOCAL.GET sett) (INT.CONST 1000) (BOOL.CONST false))
					(DROP (NULL.CONST null))
					(SET.SET (LOCAL.GET sett) (FLOAT.CONST 4.44) (BOOL.CONST false))
					(DROP (NULL.CONST null))
					(MAP.SET (LOCAL.GET map) (STR.CONST "a") (INT.CONST 4))
					(DROP (NULL.CONST null))
					(MAP.SET (LOCAL.GET map) (STR.CONST "d") (INT.CONST 5))
					(DROP (NULL.CONST null))
					(DROP (LOCAL.GET list))
					(DROP (LOCAL.GET dict))
					(DROP (LOCAL.GET sett))
					(DROP (LOCAL.GET map))
					(ENDPROGRAM)
			`.trim());
		});

		test.test('custom function calls.', () => {
			assert.strictEqual(setupScript(`{
				func inc(x: int): int => x + 1;
				inc.(42);
				func empty(): void { return; }
				empty.();
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(GLOBAL.DECL <Function> $0)
					(GLOBAL.DECL <Function> $1)
					(GLOBAL.SET $0 (FUNC.NEW inc (PARAMETERS x) {${xjs.String.dedent`
						"block-0":
							(RETURN (INT.ADD (PARAM.GET x) (INT.CONST 1)) nil)
							(ENDPROGRAM)
					`}}))
					(DROP (CALL (GLOBAL.GET $0) (INT.CONST 42)))
					(GLOBAL.SET $1 (FUNC.NEW empty {${xjs.String.dedent`
						"block-0":
							(RETURN (VOID) nil)
							(ENDPROGRAM)
					`}}))
					(DROP (CALL (GLOBAL.GET $1)))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('selects the correct overload.', () => {
			assert.strictEqual(setupScript(`{
				func inc(x: int): int => x + 1;
				func inc(x: float): float => x + 1.0;
				inc.(4.2);
				inc.(402);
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
					(DROP (CALL (GLOBAL.GET $1) (FLOAT.CONST 4.2)))
					(DROP (CALL (GLOBAL.GET $0) (INT.CONST 402)))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('named arguments.', () => {
			assert.strictEqual(setupScript(`{
				func sub($x: int, $y: int): int => x - y;
				func sub(a= x: float, b= y: float): float => x - y;
				sub.(y= 42 * 10, x= 420 / 10);
				sub.(b= 4.2 * 10.0, a= 0.42 / 0.1);
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(GLOBAL.DECL <Function> $0)
					(GLOBAL.DECL <Function> $1)
					(GLOBAL.SET $0 (FUNC.NEW sub (PARAMETERS x y) {${xjs.String.dedent`
						"block-0":
							(RETURN (INT.SUB (PARAM.GET x) (PARAM.GET y)) nil)
							(ENDPROGRAM)
					`}}))
					(GLOBAL.SET $1 (FUNC.NEW sub (PARAMETERS x y) {${xjs.String.dedent`
						"block-0":
							(RETURN (FLOAT.SUB (PARAM.GET x) (PARAM.GET y)) nil)
							(ENDPROGRAM)
					`}}))
					(LOCAL.DECL <int> $2)
					(LOCAL.SET $2 (INT.MUL (INT.CONST 42) (INT.CONST 10)))
					(LOCAL.DECL <int> $3)
					(LOCAL.SET $3 (INT.DIV (INT.CONST 420) (INT.CONST 10)))
					(DROP (CALL (GLOBAL.GET $0) (LOCAL.GET $3) (LOCAL.GET $2)))
					(LOCAL.DECL <float> $4)
					(LOCAL.SET $4 (FLOAT.MUL (FLOAT.CONST 4.2) (FLOAT.CONST 10.0)))
					(LOCAL.DECL <float> $5)
					(LOCAL.SET $5 (FLOAT.DIV (FLOAT.CONST 0.42) (FLOAT.CONST 0.1)))
					(DROP (CALL (GLOBAL.GET $1) (LOCAL.GET $5) (LOCAL.GET $4)))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('optional arguments.', () => {
			assert.strictEqual(setupScript(`{
				func add(a: int, b?: int = 1, $c?: int = 2, $d: int): int => a + b + c + d;
				add.(100, d= 104);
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
					(DROP (CALL (GLOBAL.GET $0) (INT.CONST 100) nil nil (INT.CONST 104)))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('compound base.', () => {
			assert.strictEqual(setupScript(`{
				val inc1: \\(int) => int = \\(x: int): int => x + 1;
				val inc2: \\(int) => int = \\(x: int): int => x + 2;
				(inc1 || inc2).(42);
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <Function> inc1)
					(LOCAL.SET inc1 (FUNC.NEW (PARAMETERS x) {${xjs.String.dedent`
						"block-0":
							(RETURN (INT.ADD (PARAM.GET x) (INT.CONST 1)) nil)
							(ENDPROGRAM)
					`}}))
					(LOCAL.DECL <Function> inc2)
					(LOCAL.SET inc2 (FUNC.NEW (PARAMETERS x) {${xjs.String.dedent`
						"block-0":
							(RETURN (INT.ADD (PARAM.GET x) (INT.CONST 2)) nil)
							(ENDPROGRAM)
					`}}))
					(LOCAL.DECL <Function> $0)
					(GOTO.IF (BOOL.FROM (LOCAL.GET inc1)) "block-1" "block-2")
				"block-1":
					(LOCAL.SET $0 (LOCAL.GET inc1))
					(GOTO "block-3")
				"block-2":
					(LOCAL.SET $0 (LOCAL.GET inc2))
					(GOTO "block-3")
				"block-3":
					(DROP (CALL (LOCAL.GET $0) (INT.CONST 42)))
					(ENDPROGRAM)
			`.trim());
		});
	});


	test.suite('Claim', () => {
		test.test('returns the operand.', () => {
			const {stmts, visitors: {build: {expr: VISITOR}}} = setupScript(`{
				42 as <int>;
			}`, {codegen: false});
			const expr = (stmts[0] as AST.STMT.StatementExpression).expr as AST.EXPR.Claim;
			return assert.deepStrictEqual(VISITOR.visit(expr), VISITOR.visit(expr.operand));
		});
		test.test('repeated calls are idempotent.', () => {
			const {stmts, builder, visitors: {build: {expr: VISITOR}}} = setupScript(`{
				(42 + 42 + 42) as <int | float>;
			}`, {build: false});
			assert.strictEqual(builder.instructions.length, 0);
			const expr = (stmts[0] as AST.STMT.StatementExpression).expr as AST.EXPR.Claim;
			VISITOR.visit(expr.operand);
			assert.strictEqual(builder.instructions.length, 2);
			VISITOR.visit(expr);
			assert.strictEqual(builder.instructions.length, 2);
		});
	});


	test.suite('OperationUnary', () => {
		test.test('[operator=UN_MAYBE]', () => {
			assert.strictEqual(setupScript(`{
				val mut x?: int;
				val mut y?: nat;
				val mut z?: float;
				set y = +42;
				set z = 4.2;
				delete y;
				x~?;
				y~?;
				z~?;
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <Maybe> x)
					(LOCAL.SET x (MAYBE.NEW))
					(LOCAL.DECL <Maybe> y)
					(LOCAL.SET y (MAYBE.NEW))
					(LOCAL.DECL <Maybe> z)
					(LOCAL.SET z (MAYBE.NEW))
					(LOCAL.SET y (MAYBE.NEW (NAT.CONST +42)))
					(LOCAL.SET z (MAYBE.NEW (FLOAT.CONST 4.2)))
					(LOCAL.SET y (MAYBE.NEW))
					(DROP (MAYBE.UNWRAP (LOCAL.GET x)))
					(DROP (MAYBE.UNWRAP (LOCAL.GET y)))
					(DROP (MAYBE.UNWRAP (LOCAL.GET z)))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('[operator=UN_RESULT]', () => {
			assert.strictEqual(setupScript(`{
				val x: int! = Fail.<int>(Exception.("42"));
				val y: Result.<nat> = Ok.<nat>(+42);
				val z: Result.<float, Exception> = Ok.<float>(4.2);
				x~!;
				y~!;
				z~!;
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <Exception> $0)
					(LOCAL.SET $0 (EXCP.NEW (STR.CONST "42")))
					(LOCAL.DECL <Result> x)
					(LOCAL.SET x (RESULT.NEW nil (LOCAL.GET $0)))
					(LOCAL.DECL <Result> y)
					(LOCAL.SET y (RESULT.NEW (NAT.CONST +42) nil))
					(LOCAL.DECL <Result> z)
					(LOCAL.SET z (RESULT.NEW (FLOAT.CONST 4.2) nil))
					(DROP (RESULT.UNWRAP (LOCAL.GET x)))
					(DROP (RESULT.UNWRAP (LOCAL.GET y)))
					(DROP (RESULT.UNWRAP (LOCAL.GET z)))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('[operator=NOT]', () => {
			assert.strictEqual(setupScript(`{
				!42;
				val y: int = 42 / 7;
				!(42 + y);
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(DROP (NOT (INT.CONST 42)))
					(LOCAL.DECL <int> y)
					(LOCAL.SET y (INT.DIV (INT.CONST 42) (INT.CONST 7)))
					(LOCAL.DECL <int> $0)
					(LOCAL.SET $0 (INT.ADD (INT.CONST 42) (LOCAL.GET y)))
					(DROP (NOT (LOCAL.GET $0)))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('[operator=EMP]', () => {
			assert.strictEqual(setupScript(`{
				val x: int = 42;
				?x;
				val y: int = x / 7;
				?(x + y);
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <int> x)
					(LOCAL.SET x (INT.CONST 42))
					(DROP (EMP (LOCAL.GET x)))
					(LOCAL.DECL <int> y)
					(LOCAL.SET y (INT.DIV (LOCAL.GET x) (INT.CONST 7)))
					(LOCAL.DECL <int> $0)
					(LOCAL.SET $0 (INT.ADD (LOCAL.GET x) (LOCAL.GET y)))
					(DROP (EMP (LOCAL.GET $0)))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('[operator=NEG]', () => {
			assert.strictEqual(setupScript(`{
				val mut x: int = 42;
				-x;
				val mut y: float = 42.0 / 7.0;
				-(3.0 + y);
				val mut z: int | float = if false then 42 else 4.2;
				-z;
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <int> x)
					(LOCAL.SET x (INT.CONST 42))
					(DROP (NEG (LOCAL.GET x)))
					(LOCAL.DECL <float> y)
					(LOCAL.SET y (FLOAT.DIV (FLOAT.CONST 42.0) (FLOAT.CONST 7.0)))
					(LOCAL.DECL <float> $0)
					(LOCAL.SET $0 (FLOAT.ADD (FLOAT.CONST 3.0) (LOCAL.GET y)))
					(DROP (NEG (LOCAL.GET $0)))
					(LOCAL.DECL <anything> $1)
					(GOTO.IF (BOOL.CONST false) "block-1" "block-2")
				"block-1":
					(LOCAL.SET $1 (INT.CONST 42))
					(GOTO "block-3")
				"block-2":
					(LOCAL.SET $1 (FLOAT.CONST 4.2))
					(GOTO "block-3")
				"block-3":
					(LOCAL.DECL <anything> z)
					(LOCAL.SET z (LOCAL.GET $1))
					(DROP (NEG (LOCAL.GET z)))
					(ENDPROGRAM)
			`.trim());
		});
	});


	test.suite('OperationBinaryCast', () => {
		/**
		 * Output for casting.
		 * @param return_type if 'Maybe' is given, adjusts output to maybe-casting (`as?` operator)
		 */
		function cast_output(
			block_n:     number,
			return_type: string,
			left_op:     string,
			right_op:    string,
			return_n:    number,
		): string {
			const block_then:  string  = `block-${block_n}`;
			const block_else:  string  = `block-${block_n + 1}`;
			const block_endif: string  = `block-${block_n + 2}`;
			const return_name: string  = `$${return_n}`;
			const maybe_cast:  boolean = return_type === 'Maybe';
			return xjs.String.dedent`
				${''}
					(LOCAL.DECL <${return_type}> ${return_name})
					(GOTO.IF (IS (LOCAL.GET ${left_op}) (GLOBAL.GET ${right_op})) "${block_then}" "${block_else}")
				"${block_then}":
					(LOCAL.SET ${return_name} ${maybe_cast ? `(MAYBE.NEW (LOCAL.GET ${left_op}))` : `(LOCAL.GET ${left_op})`})
					(GOTO "${block_endif}")
				"${block_else}":
					(LOCAL.SET ${return_name} ${maybe_cast ? '(MAYBE.NEW)' : '(TRAP)'})
					(GOTO "${block_endif}")
				"${block_endif}":
					(DROP (LOCAL.GET ${return_name}))
			`.trim();
		}
		test.test('[operator=IS]', () => {
			assert.strictEqual(setupScript(`{
				val n: null = null;
				${CORE_LIB_NAMES.map((t) => `n is ${t};`).join('\n')}
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <null> n)
					(LOCAL.SET n (NULL.CONST null))
					${CORE_LIB_NAMES.map((t) => `(DROP (IS (LOCAL.GET n) (GLOBAL.GET ${t})))`).join('\n\t')}
					(ENDPROGRAM)
			`.trim());
		});
		test.test('[operator=CAST]', () => {
			assert.strictEqual(setupScript(`{
				val n: anything = null;
				${CORE_LIB_NAMES.map((t) => `n as ${t};`).join('\n')}
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <null> n)
					(LOCAL.SET n (NULL.CONST null))
					${CORE_LIB_NAMES.map((t, i) => cast_output(3 * (i) + 1, i === 0 ? 'null' : 'anything', 'n', t, i)).join('\n\t')}
					(ENDPROGRAM)
			`.trim());
		});
		test.test('[operator=MAYBE]', () => {
			assert.strictEqual(setupScript(`{
				val n: anything = null;
				${CORE_LIB_NAMES.map((t) => `n as? ${t};`).join('\n')}
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <null> n)
					(LOCAL.SET n (NULL.CONST null))
					${CORE_LIB_NAMES.map((t, i) => cast_output(3 * i + 1, 'Maybe', 'n', t, i)).join('\n\t').trim()}
					(ENDPROGRAM)
			`.trim());
		});
	});


	test.test('OperationBinaryArithmetic', () => {
		assert.strictEqual(setupScript(`{
			val mut x: int = 42;
			3 + x^2 / 2^3;
		}`, {codegen: false}).builder.print(), xjs.String.dedent`
			"block-0":
				(LOCAL.DECL <int> x)
				(LOCAL.SET x (INT.CONST 42))
				(LOCAL.DECL <int> $0)
				(LOCAL.SET $0 (INT.EXP (LOCAL.GET x) (INT.CONST 2)))
				(LOCAL.DECL <int> $1)
				(LOCAL.SET $1 (INT.EXP (INT.CONST 2) (INT.CONST 3)))
				(LOCAL.DECL <int> $2)
				(LOCAL.SET $2 (INT.DIV (LOCAL.GET $0) (LOCAL.GET $1)))
				(DROP (INT.ADD (INT.CONST 3) (LOCAL.GET $2)))
				(ENDPROGRAM)
		`.trim());
	});


	test.test('OperationBinaryComparative', () => {
		assert.strictEqual(setupScript(`{
			val mut a: int = 10;
			val mut b: int = 100;
			val mut c: float = 0.1;
			val mut d: float = 0.01;
			a < b;
			c > d;
			a <= b;
			c >= d;
			a !< d;
			b !> c;
		}`, {codegen: false}).builder.print(), xjs.String.dedent`
			"block-0":
				(LOCAL.DECL <int> a)
				(LOCAL.SET a (INT.CONST 10))
				(LOCAL.DECL <int> b)
				(LOCAL.SET b (INT.CONST 100))
				(LOCAL.DECL <float> c)
				(LOCAL.SET c (FLOAT.CONST 0.1))
				(LOCAL.DECL <float> d)
				(LOCAL.SET d (FLOAT.CONST 0.01))
				(DROP (LT (LOCAL.GET a) (LOCAL.GET b)))
				(DROP (GT (LOCAL.GET c) (LOCAL.GET d)))
				(DROP (LE (LOCAL.GET a) (LOCAL.GET b)))
				(DROP (GE (LOCAL.GET c) (LOCAL.GET d)))
				(LOCAL.DECL <bool> $0)
				(LOCAL.SET $0 (LT (LOCAL.GET a) (LOCAL.GET d)))
				(DROP (NOT (LOCAL.GET $0)))
				(LOCAL.DECL <bool> $1)
				(LOCAL.SET $1 (GT (LOCAL.GET b) (LOCAL.GET c)))
				(DROP (NOT (LOCAL.GET $1)))
				(ENDPROGRAM)
		`.trim());
	});


	test.test('OperationBinaryEquality', () => {
		assert.strictEqual(setupScript(`{
			val mut a: null  = null;
			val mut b: bool  = false;
			val mut c: int   = 10;
			val mut d: float = 0.1;
			a === b;
			c ==  d;
			c !== a;
			d !=  b;
		}`, {codegen: false}).builder.print(), xjs.String.dedent`
			"block-0":
				(LOCAL.DECL <null> a)
				(LOCAL.SET a (NULL.CONST null))
				(LOCAL.DECL <bool> b)
				(LOCAL.SET b (BOOL.CONST false))
				(LOCAL.DECL <int> c)
				(LOCAL.SET c (INT.CONST 10))
				(LOCAL.DECL <float> d)
				(LOCAL.SET d (FLOAT.CONST 0.1))
				(DROP (ID (LOCAL.GET a) (LOCAL.GET b)))
				(DROP (EQ (LOCAL.GET c) (LOCAL.GET d)))
				(LOCAL.DECL <bool> $0)
				(LOCAL.SET $0 (ID (LOCAL.GET c) (LOCAL.GET a)))
				(DROP (NOT (LOCAL.GET $0)))
				(LOCAL.DECL <bool> $1)
				(LOCAL.SET $1 (EQ (LOCAL.GET d) (LOCAL.GET b)))
				(DROP (NOT (LOCAL.GET $1)))
				(ENDPROGRAM)
		`.trim());
	});


	test.suite('OperationBinaryLogical', () => {
		test.test('[operator=AND]', () => {
			assert.strictEqual(setupScript(`{
				val mut a: null  = null;
				val mut b: bool  = false;
				a && b;
				!a && !b;
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <null> a)
					(LOCAL.SET a (NULL.CONST null))
					(LOCAL.DECL <bool> b)
					(LOCAL.SET b (BOOL.CONST false))
					(LOCAL.DECL <anything> $0)
					(GOTO.IF (BOOL.FROM (LOCAL.GET a)) "block-1" "block-2")
				"block-1":
					(LOCAL.SET $0 (LOCAL.GET b))
					(GOTO "block-3")
				"block-2":
					(LOCAL.SET $0 (LOCAL.GET a))
					(GOTO "block-3")
				"block-3":
					(DROP (LOCAL.GET $0))
					(LOCAL.DECL <bool> $1)
					(LOCAL.SET $1 (NOT (LOCAL.GET a)))
					(LOCAL.DECL <bool> $2)
					(GOTO.IF (BOOL.FROM (LOCAL.GET $1)) "block-4" "block-5")
				"block-4":
					(LOCAL.SET $2 (NOT (LOCAL.GET b)))
					(GOTO "block-6")
				"block-5":
					(LOCAL.SET $2 (LOCAL.GET $1))
					(GOTO "block-6")
				"block-6":
					(DROP (LOCAL.GET $2))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('[operator=OR]', () => {
			assert.strictEqual(setupScript(`{
				val mut c: int   = 10;
				val mut d: float = 0.1;
				c || d;
				-c + 1 || 1.0 - d;
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <int> c)
					(LOCAL.SET c (INT.CONST 10))
					(LOCAL.DECL <float> d)
					(LOCAL.SET d (FLOAT.CONST 0.1))
					(LOCAL.DECL <anything> $0)
					(GOTO.IF (BOOL.FROM (LOCAL.GET c)) "block-1" "block-2")
				"block-1":
					(LOCAL.SET $0 (LOCAL.GET c))
					(GOTO "block-3")
				"block-2":
					(LOCAL.SET $0 (LOCAL.GET d))
					(GOTO "block-3")
				"block-3":
					(DROP (LOCAL.GET $0))
					(LOCAL.DECL <int> $1)
					(LOCAL.SET $1 (NEG (LOCAL.GET c)))
					(LOCAL.DECL <int> $2)
					(LOCAL.SET $2 (INT.ADD (LOCAL.GET $1) (INT.CONST 1)))
					(LOCAL.DECL <anything> $3)
					(GOTO.IF (BOOL.FROM (LOCAL.GET $2)) "block-4" "block-5")
				"block-4":
					(LOCAL.SET $3 (LOCAL.GET $2))
					(GOTO "block-6")
				"block-5":
					(LOCAL.SET $3 (FLOAT.SUB (FLOAT.CONST 1.0) (LOCAL.GET d)))
					(GOTO "block-6")
				"block-6":
					(DROP (LOCAL.GET $3))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('[operator=NAND]', () => {
			assert.strictEqual(setupScript(`{
				val mut a: null  = null;
				val mut b: bool  = false;
				a !& b;
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <null> a)
					(LOCAL.SET a (NULL.CONST null))
					(LOCAL.DECL <bool> b)
					(LOCAL.SET b (BOOL.CONST false))
					(LOCAL.DECL <anything> $0)
					(GOTO.IF (BOOL.FROM (LOCAL.GET a)) "block-1" "block-2")
				"block-1":
					(LOCAL.SET $0 (LOCAL.GET b))
					(GOTO "block-3")
				"block-2":
					(LOCAL.SET $0 (LOCAL.GET a))
					(GOTO "block-3")
				"block-3":
					(DROP (NOT (LOCAL.GET $0)))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('[operator=NOR]', () => {
			assert.strictEqual(setupScript(`{
				val mut c: int   = 10;
				val mut d: float = 0.1;
				c !| d;
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <int> c)
					(LOCAL.SET c (INT.CONST 10))
					(LOCAL.DECL <float> d)
					(LOCAL.SET d (FLOAT.CONST 0.1))
					(LOCAL.DECL <anything> $0)
					(GOTO.IF (BOOL.FROM (LOCAL.GET c)) "block-1" "block-2")
				"block-1":
					(LOCAL.SET $0 (LOCAL.GET c))
					(GOTO "block-3")
				"block-2":
					(LOCAL.SET $0 (LOCAL.GET d))
					(GOTO "block-3")
				"block-3":
					(DROP (NOT (LOCAL.GET $0)))
					(ENDPROGRAM)
			`.trim());
		});
	});


	test.test('OperationTernary', () => {
		assert.strictEqual(setupScript(`{
			val mut x: bool  = false;
			val mut y: float = 0.5;
			val mut z: float = 0.2;
			if x then y else z;
			if y < z then 0.03 + y * 2.0 else 3.0 * z + 0.02;
		}`, {codegen: false}).builder.print(), xjs.String.dedent`
			"block-0":
				(LOCAL.DECL <bool> x)
				(LOCAL.SET x (BOOL.CONST false))
				(LOCAL.DECL <float> y)
				(LOCAL.SET y (FLOAT.CONST 0.5))
				(LOCAL.DECL <float> z)
				(LOCAL.SET z (FLOAT.CONST 0.2))
				(LOCAL.DECL <float> $0)
				(GOTO.IF (LOCAL.GET x) "block-1" "block-2")
			"block-1":
				(LOCAL.SET $0 (LOCAL.GET y))
				(GOTO "block-3")
			"block-2":
				(LOCAL.SET $0 (LOCAL.GET z))
				(GOTO "block-3")
			"block-3":
				(DROP (LOCAL.GET $0))
				(LOCAL.DECL <float> $1)
				(GOTO.IF (LT (LOCAL.GET y) (LOCAL.GET z)) "block-4" "block-5")
			"block-4":
				(LOCAL.DECL <float> $2)
				(LOCAL.SET $2 (FLOAT.MUL (LOCAL.GET y) (FLOAT.CONST 2.0)))
				(LOCAL.SET $1 (FLOAT.ADD (FLOAT.CONST 0.03) (LOCAL.GET $2)))
				(GOTO "block-6")
			"block-5":
				(LOCAL.DECL <float> $3)
				(LOCAL.SET $3 (FLOAT.MUL (FLOAT.CONST 3.0) (LOCAL.GET z)))
				(LOCAL.SET $1 (FLOAT.ADD (LOCAL.GET $3) (FLOAT.CONST 0.02)))
				(GOTO "block-6")
			"block-6":
				(DROP (LOCAL.GET $1))
				(ENDPROGRAM)
		`.trim());
	});


	test.test('Switch', () => {
		assert.strictEqual(setupScript(`{
			switch 42 default true;
		}`, {codegen: false}).builder.print(), xjs.String.dedent`
			"block-0":
				(DROP (INT.CONST 42))
				(DROP (BOOL.CONST true))
				(ENDPROGRAM)
		`.trim());
		assert.strictEqual(setupScript(`{
			switch 21 + 21
				case 42 -> false
				default true;
		}`, {codegen: false}).builder.print(), xjs.String.dedent`
			"block-0":
				(LOCAL.DECL <int> $0)
				(LOCAL.SET $0 (INT.ADD (INT.CONST 21) (INT.CONST 21)))
				(LOCAL.DECL <bool> $1)
				(GOTO.IF (ID (LOCAL.GET $0) (INT.CONST 42)) "block-1" "block-2")
			"block-1":
				(LOCAL.SET $1 (BOOL.CONST false))
				(GOTO "block-3")
			"block-2":
				(LOCAL.SET $1 (BOOL.CONST true))
				(GOTO "block-3")
			"block-3":
				(DROP (LOCAL.GET $1))
				(ENDPROGRAM)
		`.trim());
		return assert.strictEqual(setupScript(`{
			switch 4.2
				case 1.1       -> 10
				case 2.0 + 0.2 -> 20
				case 3.3 | 4.4 -> 10 * 3
				default 40;
		}`, {codegen: false}).builder.print(), xjs.String.dedent`
			"block-0":
				(LOCAL.DECL <int> $0)
				(GOTO.IF (ID (FLOAT.CONST 4.2) (FLOAT.CONST 1.1)) "block-1" "block-2")
			"block-1":
				(LOCAL.SET $0 (INT.CONST 10))
				(GOTO "block-3")
			"block-2":
				(LOCAL.DECL <int> $1)
				(LOCAL.DECL <float> $2)
				(LOCAL.SET $2 (FLOAT.ADD (FLOAT.CONST 2.0) (FLOAT.CONST 0.2)))
				(GOTO.IF (ID (FLOAT.CONST 4.2) (LOCAL.GET $2)) "block-4" "block-5")
			"block-4":
				(LOCAL.SET $1 (INT.CONST 20))
				(GOTO "block-6")
			"block-5":
				(LOCAL.DECL <int> $3)
				(GOTO.IF (ID (FLOAT.CONST 4.2) (FLOAT.CONST 3.3)) "block-7" "block-8")
			"block-7":
				(LOCAL.SET $3 (INT.MUL (INT.CONST 10) (INT.CONST 3)))
				(GOTO "block-9")
			"block-8":
				(LOCAL.DECL <int> $4)
				(GOTO.IF (ID (FLOAT.CONST 4.2) (FLOAT.CONST 4.4)) "block-10" "block-11")
			"block-10":
				(LOCAL.SET $4 (INT.MUL (INT.CONST 10) (INT.CONST 3)))
				(GOTO "block-12")
			"block-11":
				(LOCAL.SET $4 (INT.CONST 40))
				(GOTO "block-12")
			"block-12":
				(LOCAL.SET $3 (LOCAL.GET $4))
				(GOTO "block-9")
			"block-9":
				(LOCAL.SET $1 (LOCAL.GET $3))
				(GOTO "block-6")
			"block-6":
				(LOCAL.SET $0 (LOCAL.GET $1))
				(GOTO "block-3")
			"block-3":
				(DROP (LOCAL.GET $0))
				(ENDPROGRAM)
		`.trim());
	});


	test.suite('ExpressionFunction', () => {
		test.test('does not hoist expression.', () => {
			assert.strictEqual(setupScript(`{
				val mut z: int = 42;
				\\(x: int): void {
					x;
					return;
				};
				\\(x: float, y: float) with (z): void {
					x + y;
					z + 10;
					return;
				};
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <int> z)
					(LOCAL.SET z (INT.CONST 42))
					(DROP (FUNC.NEW (PARAMETERS x) {${xjs.String.dedent`
						"block-0":
							(DROP (PARAM.GET x))
							(RETURN (VOID) nil)
							(ENDPROGRAM)
					`}}))
					(DROP (FUNC.NEW (CAPTURES z) (PARAMETERS x y) {${xjs.String.dedent`
						"block-0":
							(DROP (FLOAT.ADD (PARAM.GET x) (PARAM.GET y)))
							(DROP (INT.ADD (CAPT.GET z) (INT.CONST 10)))
							(RETURN (VOID) nil)
							(ENDPROGRAM)
					`}}))
					(ENDPROGRAM)
			`.trim());
		});
		test.test('nested captures.', () => {
			assert.strictEqual(setupScript(`{
				val x: str = "hello";
				val outer: \\() => \\() => \\() => str = \\() with (x): \\() => \\() => str {
					val middle: \\() => \\() => str = \\() with (x): \\() => str {
						val inner: \\() => str = \\() with (x): str {
							return x;
						};
						return inner;
					};
					return middle;
				};
				outer;
			}`, {codegen: false}).builder.print(), xjs.String.dedent`
				"block-0":
					(LOCAL.DECL <str> x)
					(LOCAL.SET x (STR.CONST "hello"))
					(LOCAL.DECL <Function> outer)
					(LOCAL.SET outer (FUNC.NEW (CAPTURES x) {${xjs.String.dedent`
						"block-0":
							(LOCAL.DECL <Function> middle)
							(LOCAL.SET middle (FUNC.NEW (CAPTURES x) {${xjs.String.dedent`
								"block-0":
									(LOCAL.DECL <Function> inner)
									(LOCAL.SET inner (FUNC.NEW (CAPTURES x) {${xjs.String.dedent`
										"block-0":
											(RETURN (CAPT.GET x) nil)
											(ENDPROGRAM)
									`}}))
									(RETURN (LOCAL.GET inner) nil)
									(ENDPROGRAM)
							`}}))
							(RETURN (LOCAL.GET middle) nil)
							(ENDPROGRAM)
					`}}))
					(DROP (LOCAL.GET outer))
					(ENDPROGRAM)
			`.trim());
		});
	});
});
