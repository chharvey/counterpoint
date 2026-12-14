import * as assert from 'node:assert';
import * as test from 'node:test';
import * as binaryen from 'binaryen.ts';
import * as xjs from 'extrajs';
import {
	Validator,
	AST,
	assert_instanceof,
	VALUE,
	TYPE,
	CORE_LIB_NAMES,
	Builder,
	OP,
	CodeGenerator,
} from '../../../src/index.ts';
import {
	FUNC_CALLS,
	assertEqualBins,
	genConst,
	setupScript,
} from '../../utils.ts';



test.suite('ValueVisitorCodegen#visit', () => {
	test.test('NoValue returns (unreachable) or (global.get $Value.VOID).', () => {
		const cg = new CodeGenerator();
		const VISITOR = new OP.ValueVisitorCodegen(cg);
		assertEqualBins(VISITOR.visit(new OP.NoValue()), cg.wasm.unreachable());
		assertEqualBins(VISITOR.visit(new OP.NoValue(true)), cg.vm.Value.VOID);
	});


	test.test('Const returns (struct.new $Value).', () => {
		const {stmts, cg, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
			null;
			false;
			@hello;
			42;
			4.2;
			"hello";
		}`, {codegen: false});
		return assertEqualBins(
			stmts.map((stmt) => VISITOR.visit(visitors.build.expr.visit((stmt as AST.STMT.StatementExpression).expr!))),
			[
				genConst(cg),
				genConst(cg, false),
				genConst(cg, 'hello', 'sym'),
				genConst(cg, 42n),
				genConst(cg, 4.2),
				genConst(cg, 'hello'),
			],
		);
	});


	test.suite('Get', () => {
		test.test('variables return (local.get).', () => {
			const {stmts, cg, wasm, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
				val mut a: null  = null;
				val mut b: bool  = false;
				val mut c: sym   = @hello;
				val mut d: int   = 42;
				val mut e: float = 4.2;
				val mut f?: str;

				a;
				b;
				c;
				d;
				e;
				f;
			}`);
			return assertEqualBins(
				stmts.slice(6).map((stmt) => VISITOR.visit(visitors.build.expr.visit((stmt as AST.STMT.StatementExpression).expr!))),
				Array.from(new Array(6), (_, i) => wasm.local.get(i, cg.vm.reftype.Value)),
			);
		});
		test.suite('getting captures.', () => {
			let actuals:   readonly binaryen.ExpressionRef[];
			let expecteds: readonly binaryen.ExpressionRef[];
			test.before(() => {
				const {stmts, cg: {vm: {reftype}}, wasm, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
					val x: int = 42;
					val mut y: float = 4.2;
					func f() with (x, ref y): void {
						x + 10;
						y + 5.2;
						return;
					}
				}`, {codegen: false});
				actuals = (stmts[2] as AST.STMT.DeclarationFunction).builder.instructions.slice(0, 2)
					.map((instr) => VISITOR.visit(((instr as OP.Drop).value as OP.Binop).operand0));
				expecteds = [
					wasm.array.get(
						wasm.local.get(0, reftype.Tuple),
						wasm.i32.const(0),
						reftype.Value,
					),
					wasm.global.get('y', reftype.Value),
				];
			});
			test.test('copy-captures return (array.get (local.get 0) (i32.const)).', () => {
				assertEqualBins(actuals[0], expecteds[0]);
			});
			test.test('ref-captures return (global.get).', () => {
				assertEqualBins(actuals[1], expecteds[1]);
			});
		});
		test.test('parameters return (ref.as_non_null (array.get (local.get 1) (i32.const))).', () => {
			const {stmts, cg: {vm: {reftype}}, wasm, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
				func f(foo: int, bar?: int = 41, $qux?: int, delta= diz?: int = 42): void {
					foo;
					bar;
					qux;
					diz;
					return;
				}
			}`, {codegen: false});
			return assertEqualBins(
				(stmts[0] as AST.STMT.DeclarationFunction).builder.instructions.filter((instr) => instr instanceof OP.Drop).map((instr) => VISITOR.visit(instr.value)),
				[0, 1, 2, 3].map((i) => wasm.ref.as_non_null(wasm.array.get(
					wasm.local.get(1, reftype.Params),
					wasm.i32.const(i),
					reftype.Value,
				))),
			);
		});
		test.test('#checkIfAbsent', () => {
			const {stmts, cg} = setupScript(`{
				func add(x: int, y?: int = 42, z?: int): int
					=> x + y + z~?;
			}`, {codegen: false});
			const fn_builder: Builder = (stmts[0] as AST.STMT.DeclarationFunction).builder;

			const fn_cg = new CodeGenerator(cg.mod, 2);
			const {wasm, vm: {reftype, reftypeNull, Value}} = fn_cg;
			const VISITOR = new OP.ValueVisitorCodegen(fn_cg);
			return xjs.Array.forEachAggregated(fn_builder.params, (schema, i) => assertEqualBins(
				VISITOR.visit(new OP.Get(OP.VarScope.PARAM, schema, BigInt(i), true)),
				Value.boolFromI32(wasm.ref.is_null(wasm.array.get(
					wasm.local.get(1, reftype.Params),
					wasm.i32.const(i),
					reftypeNull.Value,
				))),
			));
		});
		test.test('core lib classes return (global.get).', () => {
			const {stmts, cg, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
				${CORE_LIB_NAMES.join(';')};
			}`);
			const {vm: {Class: VmClass}} = cg;
			return assertEqualBins(stmts.map((stmt) => VISITOR.visit(visitors.build.expr.visit((stmt as AST.STMT.StatementExpression).expr!))), [
				VmClass.NULL,
				VmClass.BOOLEAN,
				VmClass.SYMBOL,
				VmClass.INTEGER,
				VmClass.NATURAL,
				VmClass.FLOAT,
				VmClass.STRING,
				VmClass.OBJECT,
				VmClass.LIST,
				VmClass.DICT,
				VmClass.SET,
				VmClass.MAP,
				VmClass.EXCEPTION,
				VmClass.MAYBE,
				VmClass.NONE,
				VmClass.SOME,
				VmClass.RESULT,
				VmClass.FAIL,
				VmClass.OK,
				VmClass.FUNCTION,
				VmClass.CLASS,
			]);
		});
	});


	test.test('Template returns (block) containing static repetition of (array.copy).', () => {
		const {builder, cg, wasm, visitors} = setupScript(`{
			val user: (name: str) = (name= "Alan");
			"""Hello, {{user.name}}, you have {{2 * 3}} new messages.""";
		}`);
		const {heaptype, reftype, Value} = cg.vm;

		const strings = [
			genConst(cg, 'Hello, '),
			wasm.local.get(1, reftype.Value),
			genConst(cg, ', you have '),
			wasm.local.get(3, reftype.Value),
			genConst(cg, ' new messages.'),
		].map((code) => Value.asString(code));

		const RESULT_IDX =  9;
		const OFFSET_IDX = 10;

		const string_0_get: binaryen.ExpressionRef = wasm.local.get(4, reftype.String);
		const string_1_get: binaryen.ExpressionRef = wasm.local.get(5, reftype.String);
		const string_2_get: binaryen.ExpressionRef = wasm.local.get(6, reftype.String);
		const string_3_get: binaryen.ExpressionRef = wasm.local.get(7, reftype.String);
		const string_4_get: binaryen.ExpressionRef = wasm.local.get(8, reftype.String);

		const string_0_len: binaryen.ExpressionRef = wasm.array.len(string_0_get);
		const string_1_len: binaryen.ExpressionRef = wasm.array.len(string_1_get);
		const string_2_len: binaryen.ExpressionRef = wasm.array.len(string_2_get);
		const string_3_len: binaryen.ExpressionRef = wasm.array.len(string_3_get);
		const string_4_len: binaryen.ExpressionRef = wasm.array.len(string_4_get);

		const result_get: binaryen.ExpressionRef = wasm.local.get(RESULT_IDX, reftype.String);
		const offset_get: binaryen.ExpressionRef = wasm.local.get(OFFSET_IDX, binaryen.Type.i32);
		return assertEqualBins(
			visitors.codegen.instr.visit(builder.instructions.at(-1)!),
			wasm.drop(wasm.block(null, [
				wasm.local.set(4, strings[0]),
				wasm.local.set(5, strings[1]),
				wasm.local.set(6, strings[2]),
				wasm.local.set(7, strings[3]),
				wasm.local.set(8, strings[4]),
				wasm.local.set(RESULT_IDX, wasm.array.new_default(
					heaptype.String,
					wasm.i32.add(
						wasm.i32.add(
							wasm.i32.add(
								wasm.i32.add(
									string_0_len,
									string_1_len,
								),
								string_2_len,
							),
							string_3_len,
						),
						string_4_len,
					),
				)),
				wasm.local.set(OFFSET_IDX, wasm.i32.const(0)),
				...[
					[string_0_get, string_0_len],
					[string_1_get, string_1_len],
					[string_2_get, string_2_len],
					[string_3_get, string_3_len],
				].flatMap(([str_get, str_len]) => [
					wasm.array.copy(result_get, offset_get, str_get, wasm.i32.const(0), str_len),
					wasm.local.set(OFFSET_IDX, wasm.i32.add(offset_get, str_len)),
				]),
				wasm.array.copy(result_get, offset_get, string_4_get, wasm.i32.const(0), string_4_len),
				Value.fromString(result_get),
			], reftype.Value)),
		);
	});


	test.suite('CollectionLinearNew', () => {
		test.test('empty TUPLE.NEW', () => {
			const {stmts, cg, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
				();
			}`);
			return assertEqualBins(
				VISITOR.visit(visitors.build.expr.visit((stmts[0] as AST.STMT.StatementExpression).expr!)),
				cg.vm.Value.fromTuple(cg.codegenTuple()),
			);
		});
		test.test('nonempty TUPLE.NEW', () => {
			const {stmts, cg, wasm, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
				val mut x: int = 42;
				(x, 4.2, (null,));
			}`);
			return assertEqualBins(
				VISITOR.visit(visitors.build.expr.visit((stmts[1] as AST.STMT.StatementExpression).expr!)),
				cg.vm.Value.fromTuple(cg.codegenTuple([
					wasm.local.get(0, cg.vm.reftype.Value),
					genConst(cg, 4.2),
					wasm.local.get(1, cg.vm.reftype.Value),
				])),
			);
		});
		test.test('empty LIST.NEW', () => {
			const {stmts, cg, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
				[];
			}`);
			return assertEqualBins(
				VISITOR.visit(visitors.build.expr.visit((stmts[0] as AST.STMT.StatementExpression).expr!)),
				cg.vm.Value.fromList(cg.codegenList()),
			);
		});
		test.test('nonempty LIST.NEW', () => {
			const {stmts, cg, wasm, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
				val mut x: int = 42;
				[x, 4.2, (null,), x/2, @e];
			}`);
			return assertEqualBins(
				VISITOR.visit(visitors.build.expr.visit((stmts[1] as AST.STMT.StatementExpression).expr!)),
				cg.vm.Value.fromList(cg.codegenList([
					wasm.local.get(0, cg.vm.reftypeNull.Value),
					genConst(cg, 4.2),
					wasm.local.get(1, cg.vm.reftypeNull.Value),
					wasm.local.get(2, cg.vm.reftypeNull.Value),
					genConst(cg, 'e', 'sym'),
				])),
			);
		});
		test.test('empty SET.NEW', () => {
			const {stmts, cg, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
				{};
			}`);
			return assert.strictEqual(
				binaryen.emitText(VISITOR.visit(visitors.build.expr.visit((stmts[0] as AST.STMT.StatementExpression).expr!))),
				binaryen.emitText(cg.vm.Value.fromMap(cg.codegenSet())).replaceAll('$1', '$0'),
			);
		});
		test.test('nonempty SET.NEW', () => {
			const {stmts, cg, wasm, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
				val mut x: int = 42;
				{x, 4.2, (null,), x/2, @e};
			}`);
			return assert.strictEqual(
				binaryen.emitText(VISITOR.visit(visitors.build.expr.visit((stmts[1] as AST.STMT.StatementExpression).expr!))),
				binaryen.emitText(cg.vm.Value.fromMap(cg.codegenSet([
					wasm.local.get(0, cg.vm.reftype.Value),
					genConst(cg, 4.2),
					wasm.local.get(1, cg.vm.reftype.Value),
					wasm.local.get(2, cg.vm.reftype.Value), // from TAC (local.set $2 (INT.DIV (LOCAL.GET x) (INT.CONST 2)))
					genConst(cg, 'e', 'sym'),
				]))).replaceAll('$4', '$3'),
			);
		});
	});


	test.suite('RecordNew', () => {
		test.test('empty RECORD.NEW', () => {
			// there exists no syntax for empty records, so constructing it manually
			const cg = new CodeGenerator();
			return assertEqualBins(
				new OP.ValueVisitorCodegen(cg).visit(new OP.RecordNew(new Map(), new TYPE.Record())),
				cg.vm.Value.fromRecord(cg.codegenRecord()),
			);
		});
		test.test('nonempty RECORD.NEW', () => {
			const {stmts, cg, wasm, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
				val mut x: int = 42;
				(a= x, b= 4.2, c= (null,), d= x/2, e= @e);
			}`);
			const id_a: bigint = Validator.keyId('a');
			const id_b: bigint = Validator.keyId('b');
			const id_c: bigint = Validator.keyId('c');
			const id_d: bigint = Validator.keyId('d');
			const id_e: bigint = Validator.keyId('e');
			return assertEqualBins(
				VISITOR.visit(visitors.build.expr.visit((stmts[1] as AST.STMT.StatementExpression).expr!)),
				cg.vm.Value.fromRecord(cg.codegenRecord(new Map([
					[id_a, cg.newProperty(id_a, wasm.local.get(0, cg.vm.reftype.Value))],
					[id_b, cg.newProperty(id_b, genConst(cg, 4.2))],
					[id_c, cg.newProperty(id_c, wasm.local.get(1, cg.vm.reftype.Value))],
					[id_d, cg.newProperty(id_d, wasm.local.get(2, cg.vm.reftype.Value))], // from TAC (local.set $2 (INT.DIV (LOCAL.GET x) (INT.CONST 2)))
					[id_e, cg.newProperty(id_e, genConst(cg, Symbol(id_e.toString())))],
				]))),
			);
		});
		test.test('inserts keys in source order.', () => {
			const {stmts, cg, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
				(a= 42, aa= false, b= 4.2);
				(aa= true, c= null, a= 42);
				(b= 42, bb= 4.2, bbb= null);
			}`);
			const id_b:   bigint = Validator.keyId('b');
			const id_c:   bigint = Validator.keyId('c');
			const id_a:   bigint = Validator.keyId('a');
			const id_bb:  bigint = Validator.keyId('bb');
			const id_aa:  bigint = Validator.keyId('aa');
			const id_bbb: bigint = Validator.keyId('bbb');
			return assertEqualBins(
				stmts.map((stmt) => VISITOR.visit(visitors.build.expr.visit((stmt as AST.STMT.StatementExpression).expr!))),
				[new Map([
					[id_a,  cg.newProperty(id_a,  genConst(cg, 42n))],
					[id_aa, cg.newProperty(id_aa, genConst(cg, false))],
					[id_b,  cg.newProperty(id_b,  genConst(cg, 4.2))],
				]), new Map([
					[id_aa, cg.newProperty(id_aa, genConst(cg, true))],
					[id_c,  cg.newProperty(id_c,  genConst(cg))],
					[id_a,  cg.newProperty(id_a,  genConst(cg, 42n))],
				]), new Map([
					[id_b,   cg.newProperty(id_b,   genConst(cg, 42n))],
					[id_bb,  cg.newProperty(id_bb,  genConst(cg, 4.2))],
					[id_bbb, cg.newProperty(id_bbb, genConst(cg))],
				])].map((props) => cg.vm.Value.fromRecord(cg.codegenRecord(props))),
			);
		});
	});


	test.suite('DictNew', () => {
		test.test('empty DICT.NEW', () => {
			// there exists no syntax for empty Dicts, so constructing it manually
			const cg = new CodeGenerator();
			return assertEqualBins(
				new OP.ValueVisitorCodegen(cg).visit(new OP.DictNew(new Map(), new TYPE.Dict(TYPE.INT))),
				cg.vm.Value.fromDict(cg.codegenDict()),
			);
		});
		test.test('nonempty DICT.NEW', () => {
			const {stmts, cg, wasm, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
				val mut x: int = 42;
				[a= x, b= 4.2, c= (null,), d= x/2, e= @e];
			}`);
			const id_a: bigint = Validator.keyId('a');
			const id_b: bigint = Validator.keyId('b');
			const id_c: bigint = Validator.keyId('c');
			const id_d: bigint = Validator.keyId('d');
			const id_e: bigint = Validator.keyId('e');
			return assertEqualBins(
				VISITOR.visit(visitors.build.expr.visit((stmts[1] as AST.STMT.StatementExpression).expr!)),
				cg.vm.Value.fromDict(cg.codegenDict(new Map([
					[id_a, cg.newProperty(id_a, wasm.local.get(0, cg.vm.reftype.Value))],
					[id_b, cg.newProperty(id_b, genConst(cg, 4.2))],
					[id_c, cg.newProperty(id_c, wasm.local.get(1, cg.vm.reftype.Value))],
					[id_d, cg.newProperty(id_d, wasm.local.get(2, cg.vm.reftype.Value))],
					[id_e, cg.newProperty(id_e, genConst(cg, Symbol(id_e.toString())))],
				]))),
			);
		});
		test.test('inserts keys in source order.', () => {
			const {stmts, cg, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
				[a= 42, aa= false, b= 4.2];
				[aa= true, c= null, a= 42];
				[b= 42, c= 4.2, aaa= null];
			}`);
			const id_b:   bigint = Validator.keyId('b');
			const id_c:   bigint = Validator.keyId('c');
			const id_a:   bigint = Validator.keyId('a');
			const id_aa:  bigint = Validator.keyId('aa');
			const id_aaa: bigint = Validator.keyId('aaa');
			return assertEqualBins(
				stmts.map((stmt) => VISITOR.visit(visitors.build.expr.visit((stmt as AST.STMT.StatementExpression).expr!))),
				[new Map([
					[id_a,  cg.newProperty(id_a,  genConst(cg, 42n))],
					[id_aa, cg.newProperty(id_aa, genConst(cg, false))],
					[id_b,  cg.newProperty(id_b,  genConst(cg, 4.2))],
				]), new Map([
					[id_aa, cg.newProperty(id_aa, genConst(cg, true))],
					[id_c,  cg.newProperty(id_c,  genConst(cg))],
					[id_a,  cg.newProperty(id_a,  genConst(cg, 42n))],
				]), new Map([
					[id_b,   cg.newProperty(id_b,   genConst(cg, 42n))],
					[id_c,   cg.newProperty(id_c,   genConst(cg, 4.2))],
					[id_aaa, cg.newProperty(id_aaa, genConst(cg))],
				])].map((props) => cg.vm.Value.fromDict(cg.codegenDict(props))),
			);
		});
	});


	test.suite('MapNew', () => {
		test.test('empty MAP.NEW', () => {
			// there exists no syntax for empty Maps, so constructing it manually
			const cg = new CodeGenerator();
			return assert.strictEqual(
				binaryen.emitText(new OP.ValueVisitorCodegen(cg).visit(new OP.MapNew(new Map(), new TYPE.Map(TYPE.INT, TYPE.FLOAT)))),
				binaryen.emitText(cg.vm.Value.fromMap(cg.codegenMap())).replaceAll('$1', '$0'),
			);
		});
		test.test('nonempty MAP.NEW', () => {
			const {stmts, cg, wasm, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
				val mut x: int = 42;
				{1.1 -> x, 2.2 -> 4.2, 3.3 -> (null,), 4.4 -> x/2, 5.5 -> @e};
			}`);
			return assert.strictEqual(
				binaryen.emitText(VISITOR.visit(visitors.build.expr.visit((stmts[1] as AST.STMT.StatementExpression).expr!))),
				binaryen.emitText(cg.vm.Value.fromMap(cg.codegenMap(new Map([
					[genConst(cg, 1.1), wasm.local.get(0, cg.vm.reftype.Value)],
					[genConst(cg, 2.2), genConst(cg, 4.2)],
					[genConst(cg, 3.3), wasm.local.get(1, cg.vm.reftype.Value)],
					[genConst(cg, 4.4), wasm.local.get(2, cg.vm.reftype.Value)], // from TAC (local.set $2 (INT.DIV (LOCAL.GET x) (INT.CONST 2)))
					[genConst(cg, 5.5), genConst(cg, 'e', 'sym')],
				])))).replaceAll('$4', '$3'),
			);
		});
	});


	test.test('FuncNew', () => {
		const {stmts, cg: {vm: {reftype, Value}}, wasm, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
			val u: int = 42;
			val v: int = u;
			\\(x: int, $y: int, zulu= z?: int = 42) with (v): void {
				x * y + z;
				v;
				return;
			};
		}`);
		const op_fn: OP.Value = visitors.build.expr.visit((stmts[2] as AST.STMT.StatementExpression).expr!);
		assert_instanceof(op_fn, OP.FuncNew);
		return assertEqualBins(
			VISITOR.visit(op_fn),
			Value.fromClosure(new CodeGenerator().codegenClosure( // new CodeGenerator resets the count
				3n,
				[wasm.local.get(1, reftype.Value)],
				op_fn.builder,
			)),
		);
	});


	test.test('ObjectNew', () => {
		const builder = new Builder();
		const cg      = new CodeGenerator();
		const VISITOR = new OP.ValueVisitorCodegen(cg);

		/** The class named `Class` — it has a null `class_` field. */
		const the_class_class = new OP.ObjectNew(true);
		/** The class named `Object` — its `class_` field points to the class named `Class`. */
		const the_object_class = new OP.ObjectNew(true, the_class_class.asTac(builder));
		/** A new Object instance — its `class_` field points to the class named `Object`. */
		const new_object = new OP.ObjectNew(false, the_object_class.asTac(builder));

		builder.endProgram();
		builder.codegen(cg);

		const {wasm, vm: {heaptype, reftype, Object: VmObject, Class: VmClass}} = cg;
		return assertEqualBins([
			the_class_class,
			the_object_class,
			new_object,
		].map((opcode) => VISITOR.visit(opcode)), [
			VmClass.CLASS,
			wasm.struct.new([
				wasm.ref.cast(wasm.local.get(0, reftype.Class), reftype.Class),
				wasm.ref.null(heaptype.Dict),
				VmObject.ctrPlusPlus(),
			], heaptype.Class),
			wasm.struct.new([
				wasm.ref.cast(wasm.local.get(1, reftype.Class), reftype.Class),
				wasm.ref.null(heaptype.Dict),
				VmObject.ctrPlusPlus(),
			], heaptype.Object),
		]);
	});


	test.test('ExcpNew', () => {
		const builder = new Builder();
		const cg      = new CodeGenerator();
		const VISITOR = new OP.ValueVisitorCodegen(cg);

		const actual0 = new OP.ExcpNew(new OP.Const(new VALUE.String('hello')));
		const actual1 = new OP.ExcpNew(new OP.Const(new VALUE.String('world')), actual0.asTac(builder));

		builder.endProgram();
		builder.codegen(cg);

		const {wasm, vm: {reftype}} = cg;
		return assertEqualBins([
			actual0,
			actual1,
		].map((opcode) => VISITOR.visit(opcode)), [
			cg.codegenException(wasm.ref.cast(genConst(cg, 'hello'), reftype.CplString)),
			cg.codegenException(
				wasm.ref.cast(genConst(cg, 'world'), reftype.CplString),
				wasm.ref.cast(wasm.local.get(0, reftype.Exception), reftype.Exception),
			),
		]);
	});


	test.test('MaybeNew', () => {
		const cg = new CodeGenerator();
		const VISITOR = new OP.ValueVisitorCodegen(cg);
		return assertEqualBins([
			new OP.MaybeNew(TYPE.STR),
			new OP.MaybeNew(TYPE.STR, new OP.Const(new VALUE.String('hello'))),
		].map((opcode) => VISITOR.visit(opcode)), [
			cg.codegenMaybe(),
			cg.codegenMaybe(new VALUE.String('hello').codegen(cg)),
		]);
	});


	test.test('ResultNew', () => {
		const builder = new Builder();
		const cg      = new CodeGenerator();
		const VISITOR = new OP.ValueVisitorCodegen(cg);
		const excp = new OP.ExcpNew(new OP.Const(new VALUE.String('message')));
		const value = new OP.Const(new VALUE.Integer(42n));

		const actual0 = new OP.ResultNew(false, TYPE.INT, TYPE.EXCP, excp.asTac(builder));
		const actual1 = new OP.ResultNew(true,  TYPE.INT, TYPE.EXCP, value);

		builder.endProgram();
		builder.codegen(cg);

		const {wasm, vm: {reftype}} = cg;
		return assertEqualBins([
			actual0,
			actual1,
		].map((opcode) => VISITOR.visit(opcode)), [
			cg.codegenResult(false, wasm.ref.cast(wasm.local.get(0, reftype.Exception), reftype.Exception)),
			cg.codegenResult(true, genConst(cg, 42n)),
		]);
	});


	test.test('TupleHas', () => {
		// there exists no syntax for Tuple has, so constructing it manually
		const builder = new Builder();
		const cg      = new CodeGenerator();
		const VISITOR = new OP.ValueVisitorCodegen(cg);

		const tuple: OP.ValueTac = new AST.ExprVisitorBuild().visit(AST.EXPR.Tuple.fromSource('(10, 20)')).asTac(builder);
		const actuals: readonly OP.TupleHas[] = [1n, 2n].map((idx) => new OP.TupleHas(tuple, idx));

		builder.endProgram();
		builder.codegen(cg);

		const {wasm, vm: {reftype, Value}} = cg;
		xjs.Array.forEachAggregated([1n, 2n], (idx, i) => assertEqualBins(
			VISITOR.visit(actuals[i]),
			Value.boolFromI32(wasm.i32.lt_u(
				wasm.i32.const(Number(idx)),
				wasm.array.len(Value.asTuple(wasm.local.get(0, reftype.CplTuple))),
			)),
		));
	});


	test.test('RecordHas', () => {
		// there exists no syntax for Record has, so constructing it manually
		const builder = new Builder();
		const cg      = new CodeGenerator();
		const VISITOR = new OP.ValueVisitorCodegen(cg);

		const record: OP.ValueTac = new AST.ExprVisitorBuild().visit(AST.EXPR.Record.fromSource('(a= 10, c= 20)')).asTac(builder);
		const actuals: readonly OP.RecordHas[] = ['a', 'b'].map((keysrc) => new OP.RecordHas(record, Validator.keyId(keysrc)));

		builder.endProgram();
		builder.codegen(cg);

		const {wasm, vm: {reftype, Value, Record}} = cg;
		return xjs.Array.forEachAggregated(['a', 'b'], (keysrc, i) => assertEqualBins(
			VISITOR.visit(actuals[i]),
			Value.boolFromI32(Record.hasKey(
				Value.asRecord(wasm.local.get(0, reftype.CplRecord)),
				wasm.i64.const(Validator.keyId(keysrc)),
			)),
		));
	});


	test.test('TupleGet returns (array.get).', () => {
		const {builder, cg, wasm, visitors} = setupScript(`{
			val mut x:   int                = 42;
			val mut tup: (int, int, ?: int) = (42, 43);

			(x, 43, 44).2;
			tup.0;
			tup.1;
		}`);
		const {reftype, Value} = cg.vm;
		return assertEqualBins(builder.instructions.slice(6).map((instr) => visitors.codegen.instr.visit(instr)), [
			wasm.drop(wasm.array.get(
				Value.asTuple(wasm.local.get(2, reftype.Value)),
				wasm.i32.const(2),
				reftype.Value,
			)),
			wasm.drop(wasm.array.get(
				Value.asTuple(wasm.local.get(1, reftype.Value)),
				wasm.i32.const(0),
				reftype.Value,
			)),
			wasm.drop(wasm.array.get(
				Value.asTuple(wasm.local.get(1, reftype.Value)),
				wasm.i32.const(1),
				reftype.Value,
			)),
		]);
	});


	test.test('RecordGet returns (call $Record.get).', () => {
		const {builder, cg, wasm, visitors} = setupScript(`{
			val mut x:   int                       = 42;
			val mut rec: (a: int, b: int, c?: int) = (a= 42, b= 43);

			(a= x, b= 43, c= 44).c;
			rec.a;
			rec.b;
		}`);
		const {reftype, Value, Record} = cg.vm;
		return assertEqualBins(builder.instructions.slice(6).map((instr) => visitors.codegen.instr.visit(instr)), [
			wasm.drop(Record.get(
				Value.asRecord(wasm.local.get(2, reftype.Value)),
				wasm.i64.const(Validator.keyId('c')),
			)),
			wasm.drop(Record.get(
				Value.asRecord(wasm.local.get(1, reftype.Value)),
				wasm.i64.const(Validator.keyId('a')),
			)),
			wasm.drop(Record.get(
				Value.asRecord(wasm.local.get(1, reftype.Value)),
				wasm.i64.const(Validator.keyId('b')),
			)),
		]);
	});


	test.suite('CollectionDynamicGet', () => {
		test.test('LIST.GET', () => {
			const {builder, cg, wasm, visitors} = setupScript(`{
				val mut x:    int   = 42;
				val mut list: [int] = [42, 43];

				[x, 43, 44].[1 + 1];
				list.[0];
				list.[3];
				list.[-1];
			}`);
			const {reftype, Vect, Value, List} = cg.vm;
			const list_cast: binaryen.ExpressionRef = Value.asList(wasm.local.get(1, reftype.Value));
			return assertEqualBins(builder.instructions.slice(8).map((instr) => visitors.codegen.instr.visit(instr)), [
				wasm.drop(List.get(
					Value.asList(wasm.local.get(2, reftype.Value)),
					wasm.i32.wrap_i64(Vect.asInt(Value.asPrimitive(wasm.local.get(3, reftype.Value)))),
				)),
				wasm.drop(List.get(
					list_cast,
					wasm.i32.wrap_i64(Vect.asInt(Value.asPrimitive(genConst(cg, 0n)))),
				)),
				wasm.drop(List.get(
					list_cast,
					wasm.i32.wrap_i64(Vect.asInt(Value.asPrimitive(genConst(cg, 3n)))),
				)),
				wasm.drop(List.get(
					list_cast,
					wasm.i32.wrap_i64(Vect.asInt(Value.asPrimitive(genConst(cg, -1n)))),
				)),
			]);
		});
		test.test('DICT.GET', () => {
			const {builder, cg, wasm, visitors} = setupScript(`{
				val mut x:    int    = 42;
				val mut dict: [:int] = [a= 42, c= 43];

				[a= x, b= 43, c= 44].[@b];
				dict.[@a];
				dict.[@c];
			}`);
			const {reftype, Vect, Value, Dict} = cg.vm;
			const dict_cast: binaryen.ExpressionRef = Value.asDict(wasm.local.get(1, reftype.Value));
			return assertEqualBins(builder.instructions.slice(6).map((instr) => visitors.codegen.instr.visit(instr)), [
				wasm.drop(Dict.get(
					Value.asDict(wasm.local.get(2, reftype.Value)),
					Vect.asNat(Value.asPrimitive(genConst(cg, 'b', 'sym'))),
				)),
				wasm.drop(Dict.get(
					dict_cast,
					Vect.asNat(Value.asPrimitive(genConst(cg, 'a', 'sym'))),
				)),
				wasm.drop(Dict.get(
					dict_cast,
					Vect.asNat(Value.asPrimitive(genConst(cg, 'c', 'sym'))),
				)),
			]);
		});
		test.test('SET.GET', () => {
			const {builder, cg, wasm, visitors} = setupScript(`{
				val 'set': {float} = {4.2, 2.4};
				'set'.[4.2];
				'set'.[3.3];
			}`);
			const {reftype, reftypeNull, Value, Case, Map: VmMap} = cg.vm;
			const base:         binaryen.ExpressionRef = wasm.local.get(0, reftype.Value);
			const nullish_case_0: binaryen.ExpressionRef = wasm.local.get(2, reftypeNull.Case);
			const nullish_case_1: binaryen.ExpressionRef = wasm.local.get(3, reftypeNull.Case);
			return assertEqualBins(builder.instructions.slice(2).map((instr) => visitors.codegen.instr.visit(instr)), [
				wasm.drop(wasm.block(null, [
					wasm.local.set(2, wasm.tuple.extract(VmMap.find(
						Value.asMap(base),
						genConst(cg, 4.2),
					), 1)),
					wasm.if(
						wasm.i32.or(
							wasm.ref.is_null(nullish_case_0),
							wasm.ref.eq(nullish_case_0, Case.TOMBSTONE),
						),
						genConst(cg, false),
						genConst(cg, true),
					),
				], reftype.Value)),
				wasm.drop(wasm.block(null, [
					wasm.local.set(3, wasm.tuple.extract(VmMap.find(
						Value.asMap(base),
						genConst(cg, 3.3),
					), 1)),
					wasm.if(
						wasm.i32.or(
							wasm.ref.is_null(nullish_case_1),
							wasm.ref.eq(nullish_case_1, Case.TOMBSTONE),
						),
						genConst(cg, false),
						genConst(cg, true),
					),
				], reftype.Value)),
			]);
		});
		test.test('MAP.GET', () => {
			const {builder, cg, wasm, visitors} = setupScript(`{
				val map: {float -> int} = {4.2 -> 42, 2.4 -> 24};
				map.[4.2];
				map.[3.3];
			}`);
			const {reftype, Value, Map: VmMap} = cg.vm;
			const map_cast: binaryen.ExpressionRef = Value.asMap(wasm.local.get(0, reftype.Value));
			return assertEqualBins(builder.instructions.slice(2).map((instr) => visitors.codegen.instr.visit(instr)), [
				wasm.drop(VmMap.get(
					map_cast,
					genConst(cg, 4.2),
				)),
				wasm.drop(VmMap.get(
					map_cast,
					genConst(cg, 3.3),
				)),
			]);
		});
	});


	test.suite('Call', () => {
		test.test('produces a value or a (return) containing a value–exception pair.', () => {
			const {builder, cg, wasm, visitors} = setupScript(`{
				func dub(x: int): int => x * 2;
				func crash(): nothing {
					panic Exception.("err");
				}
				func noop(): void {
					return;
				}
				dub.(42) + crash.();
				noop.();
			}`);
			const {heaptype, reftype, reftypeNull, Closure, Value} = cg.vm;

			const fn0_return_v_get: binaryen.ExpressionRef /* (ref null $Value) (ref null $Exception) */ = wasm.local.get(1, binaryen.createType([reftypeNull.Value, reftypeNull.Exception]));
			const v0_returned_get:  binaryen.ExpressionRef /* (ref null $Value) */                       = wasm.tuple.extract(fn0_return_v_get, 0);
			const v0_panicked_get:  binaryen.ExpressionRef /* (ref null $Value) */                       = wasm.tuple.extract(fn0_return_v_get, 1);

			const fn1_return_v_get: binaryen.ExpressionRef /* (ref null $Value) (ref null $Exception) */ = wasm.local.get(3, binaryen.createType([reftypeNull.Value, reftypeNull.Exception]));
			const v1_returned_get:  binaryen.ExpressionRef /* (ref null $Value) */                       = wasm.tuple.extract(fn1_return_v_get, 0);
			const v1_panicked_get:  binaryen.ExpressionRef /* (ref null $Value) */                       = wasm.tuple.extract(fn1_return_v_get, 1);

			const fn2_return_v_get: binaryen.ExpressionRef /* (ref null $Value) (ref null $Exception) */ = wasm.local.get(4, binaryen.createType([reftypeNull.Value, reftypeNull.Exception]));
			const v2_returned_get:  binaryen.ExpressionRef /* (ref null $Value) */                       = wasm.tuple.extract(fn2_return_v_get, 0);
			const v2_panicked_get:  binaryen.ExpressionRef /* (ref null $Value) */                       = wasm.tuple.extract(fn2_return_v_get, 1);

			const null_params: binaryen.ExpressionRef /* (ref null $Params) */ = wasm.ref.null(heaptype.Params);
			return assertEqualBins([7, 9, 11].map((i) => visitors.codegen.instr.visit(builder.instructions[i])), [
				wasm.local.set(0, wasm.block(null, [
					wasm.local.set(1, Closure.call(
						Value.asClosure(wasm.global.get('$0', reftype.Value)),
						wasm.array.new_fixed(heaptype.Params, [genConst(cg, 42n)]),
					)),
					wasm.if(
						wasm.ref.is_null(v0_panicked_get),
						wasm.ref.as_non_null(v0_returned_get),
						wasm.return(fn0_return_v_get),
					),
				], reftype.Value)),
				wasm.local.set(2, wasm.block(null, [
					wasm.local.set(3, Closure.call(
						Value.asClosure(wasm.global.get('$1', reftype.Value)),
						null_params,
					)),
					wasm.if(
						wasm.ref.is_null(v1_panicked_get),
						wasm.ref.as_non_null(v1_returned_get),
						wasm.return(fn1_return_v_get),
					),
				], reftype.Value)),
				wasm.drop(wasm.block(null, [
					wasm.local.set(4, Closure.call(
						Value.asClosure(wasm.global.get('$2', reftype.Value)),
						null_params,
					)),
					wasm.if(
						wasm.ref.is_null(v2_panicked_get),
						wasm.ref.as_non_null(v2_returned_get),
						wasm.return(fn2_return_v_get),
					),
				], reftype.Value)),
			]);
		});
		test.test('calls hoisted function.', () => {
			const {builder, cg, wasm, visitors} = setupScript(`{
				noop.();
				func noop(): void {
					return;
				}
			}`);
			const {heaptype, reftype, reftypeNull, Closure, Value} = cg.vm;

			const fn_return_v_get: binaryen.ExpressionRef /* (ref null $Value) (ref null $Exception) */ = wasm.local.get(0, binaryen.createType([reftypeNull.Value, reftypeNull.Exception]));
			const v_returned_get:  binaryen.ExpressionRef /* (ref null $Value) */                       = wasm.tuple.extract(fn_return_v_get, 0);
			const v_panicked_get:  binaryen.ExpressionRef /* (ref null $Value) */                       = wasm.tuple.extract(fn_return_v_get, 1);

			const null_params: binaryen.ExpressionRef /* (ref null $Params) */ = wasm.ref.null(heaptype.Params);
			return assertEqualBins(visitors.codegen.instr.visit(builder.instructions[1]), wasm.drop(wasm.block(null, [
				wasm.local.set(0, Closure.call(
					Value.asClosure(wasm.global.get('$0', reftype.Value)),
					null_params,
				)),
				wasm.if(
					wasm.ref.is_null(v_panicked_get),
					wasm.ref.as_non_null(v_returned_get),
					wasm.return(fn_return_v_get),
				),
			], reftype.Value)));
		});
		test.test('hoisted overloads.', () => {
			const {builder, cg, wasm, visitors} = setupScript(`{
				dub.(42);
				dub.(4.2);
				func dub(x: int): int => x * 2;
				func dub(y: float): float => y * 2.0;
			}`);
			const {heaptype, reftype, reftypeNull, Closure, Value} = cg.vm;

			const fn0_return_v_get: binaryen.ExpressionRef /* (ref null $Value) (ref null $Exception) */ = wasm.local.get(0, binaryen.createType([reftypeNull.Value, reftypeNull.Exception]));
			const v0_returned_get:  binaryen.ExpressionRef /* (ref null $Value) */                       = wasm.tuple.extract(fn0_return_v_get, 0);
			const v0_panicked_get:  binaryen.ExpressionRef /* (ref null $Value) */                       = wasm.tuple.extract(fn0_return_v_get, 1);

			const fn1_return_v_get: binaryen.ExpressionRef /* (ref null $Value) (ref null $Exception) */ = wasm.local.get(1, binaryen.createType([reftypeNull.Value, reftypeNull.Exception]));
			const v1_returned_get:  binaryen.ExpressionRef /* (ref null $Value) */                       = wasm.tuple.extract(fn1_return_v_get, 0);
			const v1_panicked_get:  binaryen.ExpressionRef /* (ref null $Value) */                       = wasm.tuple.extract(fn1_return_v_get, 1);

			return assertEqualBins(builder.instructions.slice(2, 4).map((instr) => visitors.codegen.instr.visit(instr)), [
				wasm.drop(wasm.block(null, [
					wasm.local.set(0, Closure.call(
						Value.asClosure(wasm.global.get('$0', reftype.Value)),
						wasm.array.new_fixed(heaptype.Params, [genConst(cg, 42n)]),
					)),
					wasm.if(
						wasm.ref.is_null(v0_panicked_get),
						wasm.ref.as_non_null(v0_returned_get),
						wasm.return(fn0_return_v_get),
					),
				], reftype.Value)),
				wasm.drop(wasm.block(null, [
					wasm.local.set(1, Closure.call(
						Value.asClosure(wasm.global.get('$1', reftype.Value)),
						wasm.array.new_fixed(heaptype.Params, [genConst(cg, 4.2)]),
					)),
					wasm.if(
						wasm.ref.is_null(v1_panicked_get),
						wasm.ref.as_non_null(v1_returned_get),
						wasm.return(fn1_return_v_get),
					),
				], reftype.Value)),
			]);
		});
		test.test('named arguments.', () => {
			const {builder, cg, wasm, visitors} = setupScript(`{
				func sub($x: int, $y: int): int => x - y;
				sub.(y= 42 * 10, x= 420 / 10);
			}`);
			const {heaptype, reftype, reftypeNull, Closure, Value, op} = cg.vm;

			const fn_return_v_get: binaryen.ExpressionRef /* (ref null $Value) (ref null $Exception) */ = wasm.local.get(2, binaryen.createType([reftypeNull.Value, reftypeNull.Exception]));
			const v_returned_get:  binaryen.ExpressionRef /* (ref null $Value) */                       = wasm.tuple.extract(fn_return_v_get, 0);
			const v_panicked_get:  binaryen.ExpressionRef /* (ref null $Value) */                       = wasm.tuple.extract(fn_return_v_get, 1);

			const default_value: binaryen.ExpressionRef /* (ref $Value) */ = wasm.struct.new_default(heaptype.Value);
			return assertEqualBins(builder.instructions.slice(2).map((instr) => visitors.codegen.instr.visit(instr)), [
				wasm.local.set(0, default_value),
				wasm.local.set(0, op.intMul(genConst(cg, 42n), genConst(cg, 10n))),
				wasm.local.set(1, default_value),
				wasm.local.set(1, op.intDiv(genConst(cg, 420n), genConst(cg, 10n))),
				wasm.drop(wasm.block(null, [
					wasm.local.set(2, Closure.call(
						Value.asClosure(wasm.global.get('$0', reftype.Value)),
						wasm.array.new_fixed(heaptype.Params, [wasm.local.get(1, reftype.Value), wasm.local.get(0, reftype.Value)]),
					)),
					wasm.if(
						wasm.ref.is_null(v_panicked_get),
						wasm.ref.as_non_null(v_returned_get),
						wasm.return(fn_return_v_get),
					),
				], reftype.Value)),
			]);
		});
		test.test('optional arguments.', () => {
			const {builder, cg, cg: {vm: {heaptype, reftype, reftypeNull, Closure, Value}}, wasm, visitors} = setupScript(`{
				func add(a: int, b?: int = 1, $c?: int = 2, $d: int): int => a + b + c + d;
				add.(100, d= 104);
			}`);

			const fn_return_v_get: binaryen.ExpressionRef /* (ref null $Value) (ref null $Exception) */ = wasm.local.get(0, binaryen.createType([reftypeNull.Value, reftypeNull.Exception]));
			const v_returned_get:  binaryen.ExpressionRef /* (ref null $Value) */                       = wasm.tuple.extract(fn_return_v_get, 0);
			const v_panicked_get:  binaryen.ExpressionRef /* (ref null $Value) */                       = wasm.tuple.extract(fn_return_v_get, 1);

			return assertEqualBins(builder.instructions.slice(2).map((instr) => visitors.codegen.instr.visit(instr)), [
				wasm.drop(wasm.block(null, [
					wasm.local.set(0, Closure.call(
						Value.asClosure(wasm.global.get('$0', reftype.Value)),
						wasm.array.new_fixed(heaptype.Params, [
							genConst(cg, 100n),
							wasm.ref.null(heaptype.Value),
							wasm.ref.null(heaptype.Value),
							genConst(cg, 104n),
						]),
					)),
					wasm.if(
						wasm.ref.is_null(v_panicked_get),
						wasm.ref.as_non_null(v_returned_get),
						wasm.return(fn_return_v_get),
					),
				], reftype.Value)),
			]);
		});
		test.test('built-in function calls.', () => {
			const {builder, cg, cg: {vm: {reftype, reftypeNull, Vect, Case, List, Dict, Map: VmMap, Value}}, wasm, visitors} = setupScript(FUNC_CALLS);
			function codegen_get(
				collection: {readonly idx: number, readonly value: binaryen.ExpressionRef /* T */, readonly type: binaryen.Type},
				accessor:   {readonly idx: number, readonly value: binaryen.ExpressionRef /* U */, readonly type: binaryen.Type},
				has_fn:        (coll: typeof collection.value, acc: typeof accessor.value) => binaryen.ExpressionRef /* i32 */,
				get_fn:        (coll: typeof collection.value, acc: typeof accessor.value) => binaryen.ExpressionRef /* (ref $Value) */,
			): binaryen.ExpressionRef /* (ref $Maybe) */ {
				const has: binaryen.ExpressionRef /* i32 */ = has_fn(
					wasm.local.get(collection.idx, collection.type),
					wasm.local.get(accessor.idx,   accessor.type),
				);
				const get: binaryen.ExpressionRef /* (ref $Value) */ = get_fn(
					wasm.local.get(collection.idx, collection.type),
					wasm.local.get(accessor.idx,   accessor.type),
				);
				return wasm.block(null, [
					wasm.local.set(collection.idx, collection.value),
					wasm.local.set(accessor.idx,   accessor.value),
					wasm.if(
						has,
						cg.codegenMaybe(get),
						cg.codegenMaybe(),
					),
				], reftype.Maybe);
			}
			const list: binaryen.ExpressionRef /* (ref $Value) */ = wasm.local.get(0, reftype.Value);
			const dict: binaryen.ExpressionRef /* (ref $Value) */ = wasm.local.get(1, reftype.Value);
			const sett: binaryen.ExpressionRef /* (ref $Value) */ = wasm.local.get(2, reftype.Value);
			const mapp: binaryen.ExpressionRef /* (ref $Value) */ = wasm.local.get(4, reftype.Value);
			return assertEqualBins(builder.instructions.slice(8, 27).map((instr) => visitors.codegen.instr.visit(instr)), [
				codegen_get(
					{idx: 6, value: Value.asList(list),                                                 type: reftype.List},
					{idx: 7, value: wasm.i32.wrap_i64(Vect.asInt(Value.asPrimitive(genConst(cg, 0n)))), type: binaryen.Type.i32},
					List.hasIndex.bind(List),
					List.get.bind(List),
				),
				codegen_get(
					{idx: 8, value: Value.asList(list),                                                 type: reftype.List},
					{idx: 9, value: wasm.i32.wrap_i64(Vect.asInt(Value.asPrimitive(genConst(cg, 3n)))), type: binaryen.Type.i32},
					List.hasIndex.bind(List),
					List.get.bind(List),
				),
				codegen_get(
					{idx: 10, value: Value.asDict(dict),                                      type: reftype.Dict},
					{idx: 11, value: Vect.asNat(Value.asPrimitive(genConst(cg, 'a', 'sym'))), type: binaryen.Type.i64},
					Dict.hasKey.bind(Dict),
					Dict.get.bind(Dict),
				),
				codegen_get(
					{idx: 12, value: Value.asDict(dict),                                      type: reftype.Dict},
					{idx: 13, value: Vect.asNat(Value.asPrimitive(genConst(cg, 'd', 'sym'))), type: binaryen.Type.i64},
					Dict.hasKey.bind(Dict),
					Dict.get.bind(Dict),
				),
				wasm.block(null, [
					wasm.local.set(14, wasm.tuple.extract(VmMap.find(
						Value.asMap(sett),
						genConst(cg, 3000n),
					), 1)),
					wasm.if(
						wasm.i32.or(
							wasm.ref.is_null(wasm.local.get(14, reftypeNull.Case)),
							wasm.ref.eq(wasm.local.get(14, reftypeNull.Case), Case.TOMBSTONE),
						),
						Value.FALSE,
						Value.TRUE,
					),
				], reftype.Value),
				wasm.block(null, [
					wasm.local.set(15, wasm.tuple.extract(VmMap.find(
						Value.asMap(sett),
						genConst(cg, 4000n),
					), 1)),
					wasm.if(
						wasm.i32.or(
							wasm.ref.is_null(wasm.local.get(15, reftypeNull.Case)),
							wasm.ref.eq(wasm.local.get(15, reftypeNull.Case), Case.TOMBSTONE),
						),
						Value.FALSE,
						Value.TRUE,
					),
				], reftype.Value),
				wasm.block(null, [
					wasm.local.set(16, wasm.tuple.extract(VmMap.find(
						Value.asMap(sett),
						genConst(cg, 4.44),
					), 1)),
					wasm.if(
						wasm.i32.or(
							wasm.ref.is_null(wasm.local.get(16, reftypeNull.Case)),
							wasm.ref.eq(wasm.local.get(16, reftypeNull.Case), Case.TOMBSTONE),
						),
						Value.FALSE,
						Value.TRUE,
					),
				], reftype.Value),
				codegen_get(
					{idx: 17, value: Value.asMap(mapp), type: reftype.Map},
					{idx: 18, value: genConst(cg, 'a'), type: reftype.Value},
					VmMap.hasAnt.bind(VmMap),
					VmMap.get.bind(VmMap),
				),
				codegen_get(
					{idx: 19, value: Value.asMap(mapp), type: reftype.Map},
					{idx: 20, value: genConst(cg, 'd'), type: reftype.Value},
					VmMap.hasAnt.bind(VmMap),
					VmMap.get.bind(VmMap),
				),
				codegen_get(
					{idx: 21, value: Value.asMap(mapp),        type: reftype.Map},
					{idx: 22, value: genConst(cg, 'a', 'sym'), type: reftype.Value},
					VmMap.hasAnt.bind(VmMap),
					VmMap.get.bind(VmMap),
				),
				wasm.block(null, [
					List.set(
						Value.asList(list),
						wasm.i32.wrap_i64(Vect.asInt(Value.asPrimitive(genConst(cg, 0n)))),
						genConst(cg, 4000n),
					),
					Value.VOID,
				], reftype.Value),
				wasm.block(null, [
					List.set(
						Value.asList(list),
						wasm.i32.wrap_i64(Vect.asInt(Value.asPrimitive(genConst(cg, 3n)))),
						genConst(cg, 5000n),
					),
					Value.VOID,
				], reftype.Value),
				wasm.block(null, [
					Dict.set(
						Value.asDict(dict),
						Vect.asNat(Value.asPrimitive(genConst(cg, 'a', 'sym'))),
						genConst(cg, 4n),
					),
					Value.VOID,
				], reftype.Value),
				wasm.block(null, [
					Dict.set(
						Value.asDict(dict),
						Vect.asNat(Value.asPrimitive(genConst(cg, 'd', 'sym'))),
						genConst(cg, 5n),
					),
					Value.VOID,
				], reftype.Value),
				wasm.block(null, [
					VmMap.set(
						Value.asMap(sett),
						genConst(cg, 4000n),
						Value.NULL,
					),
					Value.VOID,
				], reftype.Value),
				wasm.block(null, [
					wasm.drop(VmMap.delete(
						Value.asMap(sett),
						genConst(cg, 1000n),
					)),
					Value.VOID,
				], reftype.Value),
				wasm.block(null, [
					wasm.drop(VmMap.delete(
						Value.asMap(sett),
						genConst(cg, 4.44),
					)),
					Value.VOID,
				], reftype.Value),
				wasm.block(null, [
					VmMap.set(
						Value.asMap(mapp),
						genConst(cg, 'a'),
						genConst(cg, 4n),
					),
					Value.VOID,
				], reftype.Value),
				wasm.block(null, [
					VmMap.set(
						Value.asMap(mapp),
						genConst(cg, 'd'),
						genConst(cg, 5n),
					),
					Value.VOID,
				], reftype.Value),
			].map((expr) => wasm.drop(expr)));
		});
	});


	test.suite('Unop', () => {
		test.test('Returns custom WASM functions.', () => {
			const {stmts, cg, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
				Boolean.(null);
				Boolean.(false);
				Boolean.(true);
				Boolean.(@hello);
				Boolean.(-0);
				Boolean.(-42);
				Boolean.(+0);
				Boolean.(+42);
				Boolean.(0.0);
				Boolean.(4.2);
				Boolean.("hello");

				Integer.(+42);
				Integer.(4.2);
				Natural.(42);
				Natural.(4.2);
				Float.(+42);
				Float.(42);

				String.(null);
				String.(42);
				String.("hello");

				!null;
				!false;
				!@hello;
				!42;
				!4.2;

				?null;
				?false;
				?@hello;
				?42;
				?4.2;

				-(42);
				-(4.2);
			}`, {codegen: false});
			const id_hello = Validator.keyId('hello');
			return assertEqualBins(
				stmts.map((stmt) => VISITOR.visit(visitors.build.expr.visit((stmt as AST.STMT.StatementExpression).expr!))),
				[
					cg.vm.op.not(cg.vm.op.not(genConst(cg, null))),
					cg.vm.op.not(cg.vm.op.not(genConst(cg, false))),
					cg.vm.op.not(cg.vm.op.not(genConst(cg, true))),
					cg.vm.op.not(cg.vm.op.not(genConst(cg, Symbol(id_hello.toString())))),
					cg.vm.op.not(cg.vm.op.not(genConst(cg, -0n))),
					cg.vm.op.not(cg.vm.op.not(genConst(cg, -42n))),
					cg.vm.op.not(cg.vm.op.not(genConst(cg, 0n, 'nat'))),
					cg.vm.op.not(cg.vm.op.not(genConst(cg, 42n, 'nat'))),
					cg.vm.op.not(cg.vm.op.not(genConst(cg, 0.0))),
					cg.vm.op.not(cg.vm.op.not(genConst(cg, 4.2))),
					cg.vm.op.not(cg.vm.op.not(genConst(cg, 'hello'))),

					cg.vm.op.toInt(genConst(cg, 42n, 'nat')),
					cg.vm.op.toInt(genConst(cg, 4.2)),
					cg.vm.op.toNat(genConst(cg, 42n)),
					cg.vm.op.toNat(genConst(cg, 4.2)),
					cg.vm.op.toFloat(genConst(cg, 42n, 'nat')),
					cg.vm.op.toFloat(genConst(cg, 42n)),

					cg.vm.op.toStr(genConst(cg)),
					cg.vm.op.toStr(genConst(cg, 42n)),
					cg.vm.op.toStr(genConst(cg, 'hello')),

					cg.vm.op.not(genConst(cg)),
					cg.vm.op.not(genConst(cg, false)),
					cg.vm.op.not(genConst(cg, Symbol(id_hello.toString()))),
					cg.vm.op.not(genConst(cg, 42n)),
					cg.vm.op.not(genConst(cg, 4.2)),

					cg.vm.op.isEmpty(genConst(cg)),
					cg.vm.op.isEmpty(genConst(cg, false)),
					cg.vm.op.isEmpty(genConst(cg, Symbol(id_hello.toString()))),
					cg.vm.op.isEmpty(genConst(cg, 42n)),
					cg.vm.op.isEmpty(genConst(cg, 4.2)),

					cg.vm.op.negate(genConst(cg, 42n)),
					cg.vm.op.negate(genConst(cg, 4.2)),
				],
			);
		});
		test.test('LIST.COUNT', () => {
			const {stmts, cg, wasm, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
				val mut x: int = 42;
				val list: [int] = [x, 43, 44];
				list;
			}`);
			const {Vect, Value, List} = cg.vm;
			// there exists no syntax for List count, so constructing it manually
			const list = visitors.build.expr.visit((stmts[2] as AST.STMT.StatementExpression).expr!) as OP.Get;
			const unop = new OP.Unop(OP.OpCode.LIST_COUNT, list, TYPE.NAT);
			return assertEqualBins(
				VISITOR.visit(unop),
				Value.fromNat(Vect.newNat(wasm.i64.extend_i32_u(List.count(Value.asList(VISITOR.visit(list)))))),
			);
		});
		test.test('DICT.COUNT', () => {
			const {stmts, cg, wasm, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
				val mut x: int = 42;
				val dict: [:int] = [a= x, b= 43, c= 44];
				dict;
			}`);
			const {Vect, Value, Dict} = cg.vm;
			// there exists no syntax for Dict count, so constructing it manually
			const dict = visitors.build.expr.visit((stmts[2] as AST.STMT.StatementExpression).expr!) as OP.Get;
			const unop = new OP.Unop(OP.OpCode.DICT_COUNT, dict, TYPE.NAT);
			return assertEqualBins(
				VISITOR.visit(unop),
				Value.fromNat(Vect.newNat(wasm.i64.extend_i32_u(Dict.count(Value.asDict(VISITOR.visit(dict)))))),
			);
		});
		test.test('SET.COUNT', () => {
			const {stmts, cg, wasm, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
				val mut x: int = 42;
				val 'set': {int} = {x, 43, 44};
				'set';
			}`);
			const {Vect, Value, Map: VmMap} = cg.vm;
			// there exists no syntax for Set count, so constructing it manually
			const set  = visitors.build.expr.visit((stmts[2] as AST.STMT.StatementExpression).expr!) as OP.Get;
			const unop = new OP.Unop(OP.OpCode.SET_COUNT, set, TYPE.NAT);
			return assertEqualBins(
				VISITOR.visit(unop),
				Value.fromNat(Vect.newNat(wasm.i64.extend_i32_u(VmMap.count(Value.asMap(VISITOR.visit(set)))))),
			);
		});
		test.test('MAP.COUNT', () => {
			const {stmts, cg, wasm, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
				val mut x: int = 42;
				val map: {float -> int} = {1.1 -> x, 2.2 -> 43, 3.3 -> 44};
				map;
			}`);
			const {Vect, Value, Map: VmMap} = cg.vm;
			// there exists no syntax for Map count, so constructing it manually
			const map  = visitors.build.expr.visit((stmts[2] as AST.STMT.StatementExpression).expr!) as OP.Get;
			const unop = new OP.Unop(OP.OpCode.MAP_COUNT, map, TYPE.NAT);
			return assertEqualBins(
				VISITOR.visit(unop),
				Value.fromNat(Vect.newNat(wasm.i64.extend_i32_u(VmMap.count(Value.asMap(VISITOR.visit(map)))))),
			);
		});
		test.suite('instance of None/Fail.', () => {
			([OP.OpCode.NONE_IS, OP.OpCode.FAIL_IS] as const).forEach((operator, i) => {
				test.test(`[operator=${OP.OpCode[operator]}]`, () => {
					const {stmts, cg, wasm, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
						val mut a?: str;
						val mut b?: str;
						set b = "hello";
						val c: str? = None.<str>();
						val d: str? = Some.<str>("world");
						val e: int! = Fail.<int>(Exception.("message"));
						val f: int! = Ok.<int>(42);
						a;
						b;
						c;
						d;
						e;
						f;
					}`);
					const {reftype, op} = cg.vm;
					// there exists no syntax for “is None”/“is Fail”, so constructing it manually
					return assertEqualBins(stmts.slice(7).map((stmt) => VISITOR.visit(new OP.Unop(
						operator,
						visitors.build.expr.visit((stmt as AST.STMT.StatementExpression).expr!) as OP.Get,
						TYPE.BOOL,
					))), [0, 1, 2, 3, 5, 6].map((j) => [op.isNone, op.isFail][i](wasm.local.get(j, reftype.Value)))); // local index 4 is the decl for the Exception argument
				});
			});
		});
		test.test('MAYBE.UNWRAP', () => {
			const {builder, cg, wasm, visitors} = setupScript(`{
				val mut x?: str;
				val mut y?: int;
				set y = 42;
				x~?;
				y~?;
			}`);
			const {reftype, op} = cg.vm;
			return assertEqualBins(builder.instructions.slice(5).map((instr) => visitors.codegen.instr.visit(instr)), [
				wasm.drop(op.unwrapMaybe(wasm.local.get(0, reftype.Value))),
				wasm.drop(op.unwrapMaybe(wasm.local.get(1, reftype.Value))),
			]);
		});
		test.test('RESULT.UNWRAP', () => {
			const {builder, cg, wasm, visitors} = setupScript(`{
				val x: int! = Fail.<int>(Exception.("42"));
				val y: Result.<nat> = Ok.<nat>(+42);
				val z: Result.<float, Exception> = Ok.<float>(4.2);
				x~!;
				y~!;
				z~!;
			}`);
			const {reftype, op} = cg.vm;
			return assertEqualBins(
				builder.instructions.slice(8).map((instr) => visitors.codegen.instr.visit(instr)),
				[1, 2, 3].map((i) => wasm.drop(op.unwrapResult(wasm.local.get(i, reftype.Value)))),
			);
		});
		test.test('RESULT.EXTRACT', () => {
			const {stmts, cg, wasm, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
				val x: int! = Fail.<int>(Exception.("42"));
				val y: Result.<nat> = Ok.<nat>(+42);
				val z: Result.<float, Exception> = Ok.<float>(4.2);
				x;
				y;
				z;
			}`);
			const {reftype, op} = cg.vm;
			// there exists no syntax for Result extract, so constructing it manually
			return assertEqualBins(stmts.slice(3).map((stmt) => VISITOR.visit(new OP.Unop(
				OP.OpCode.RESULT_EXTRACT,
				visitors.build.expr.visit((stmt as AST.STMT.StatementExpression).expr!) as OP.Get,
				TYPE.EXCP,
			))), [1, 2, 3].map((i) => op.extractResult(wasm.local.get(i, reftype.Value))));
		});
	});


	test.suite('Binop', () => {
		test.test('custom WASM arithmetic/comparative functions.', () => {
			const {stmts, cg, visitors, visitors: {codegen: {value: VISITOR}}} = setupScript(`{
				2 + 3;
				2 - 3;
				2 * 3;
				2 / 3;
				2 ^ 3;

				+2 + +3;
				+2 - +3;
				+2 * +3;
				+2 / +3;
				+2 ^ +3;

				2.0 + 3.0;
				2.0 - 3.0;
				2.0 * 3.0;
				2.0 / 3.0;
				2.0 ^ 3.0;

				2 < 3.0;
				2 > 3.0;
				2 <= 3.0;
				2 >= 3.0;

				2.0 === 3;
				2.0 ==  3;
			}`, {codegen: false});
			return assertEqualBins(
				stmts.map((stmt) => VISITOR.visit(visitors.build.expr.visit((stmt as AST.STMT.StatementExpression).expr!))),
				[
					cg.vm.op.intAdd(genConst(cg, 2n), genConst(cg, 3n)),
					cg.vm.op.intSub(genConst(cg, 2n), genConst(cg, 3n)),
					cg.vm.op.intMul(genConst(cg, 2n), genConst(cg, 3n)),
					cg.vm.op.intDiv(genConst(cg, 2n), genConst(cg, 3n)),
					cg.vm.op.intExp(genConst(cg, 2n), genConst(cg, 3n)),

					cg.vm.op.natAdd(genConst(cg, 2n, 'nat'), genConst(cg, 3n, 'nat')),
					cg.vm.op.natSub(genConst(cg, 2n, 'nat'), genConst(cg, 3n, 'nat')),
					cg.vm.op.natMul(genConst(cg, 2n, 'nat'), genConst(cg, 3n, 'nat')),
					cg.vm.op.natDiv(genConst(cg, 2n, 'nat'), genConst(cg, 3n, 'nat')),
					cg.vm.op.natExp(genConst(cg, 2n, 'nat'), genConst(cg, 3n, 'nat')),

					cg.vm.op.floatAdd(genConst(cg, 2.0), genConst(cg, 3.0)),
					cg.vm.op.floatSub(genConst(cg, 2.0), genConst(cg, 3.0)),
					cg.vm.op.floatMul(genConst(cg, 2.0), genConst(cg, 3.0)),
					cg.vm.op.floatDiv(genConst(cg, 2.0), genConst(cg, 3.0)),
					cg.vm.op.floatExp(genConst(cg, 2.0), genConst(cg, 3.0)),

					cg.vm.op.lt(genConst(cg, 2n), genConst(cg, 3.0)),
					cg.vm.op.gt(genConst(cg, 2n), genConst(cg, 3.0)),
					cg.vm.op.le(genConst(cg, 2n), genConst(cg, 3.0)),
					cg.vm.op.ge(genConst(cg, 2n), genConst(cg, 3.0)),

					cg.vm.op.id(genConst(cg, 2.0), genConst(cg, 3n)),
					cg.vm.op.eq(genConst(cg, 2.0), genConst(cg, 3n)),
				],
			);
		});
		test.test('[operator=IS]', () => {
			const {builder, cg, wasm, visitors} = setupScript(`{
				${CORE_LIB_NAMES.map((classname) => `null is ${classname};`).join('\n')};
			}`);
			const {vm: {op, Class: VmClass}} = cg;
			const operand: binaryen.ExpressionRef = genConst(cg);
			return assertEqualBins(builder.instructions.map((instr) => visitors.codegen.instr.visit(instr)), [
				VmClass.NULL,
				VmClass.BOOLEAN,
				VmClass.SYMBOL,
				VmClass.INTEGER,
				VmClass.NATURAL,
				VmClass.FLOAT,
				VmClass.STRING,
				VmClass.OBJECT,
				VmClass.LIST,
				VmClass.DICT,
				VmClass.SET,
				VmClass.MAP,
				VmClass.EXCEPTION,
				VmClass.MAYBE,
				VmClass.NONE,
				VmClass.SOME,
				VmClass.RESULT,
				VmClass.FAIL,
				VmClass.OK,
				VmClass.FUNCTION,
				VmClass.CLASS,
			].map((klass) => wasm.drop(op.is(operand, klass))));
		});
	});
});
