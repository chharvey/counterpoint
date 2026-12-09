import * as test from 'node:test';
import * as binaryen from 'binaryen.ts';
import {
	VALUE,
	Builder,
	OP,
	CodeGenerator,
} from '../../src/index.ts';
import {
	repeat,
	assertEqualBins,
	genConst,
} from '../utils.ts';



test.suite('CodeGenerator', () => {
	let cg:   CodeGenerator;
	let wasm: binaryen.ExpressionBuilder;

	test.beforeEach(() => {
		cg   = new CodeGenerator();
		wasm = cg.wasm;
	});


	test.suite('#newVect', () => {
		test.test('returns `unreachable` arg.', () => {
			assertEqualBins(
				cg.newVect(wasm.unreachable()),
				wasm.unreachable(),
			);
		});
		test.test('returns v128.', () => {
			const {Vect} = cg.vm;
			assertEqualBins([
				cg.newVect(wasm.i64.const(42n)),
				cg.newVect(wasm.i64.const(42n), {unsigned: true}),
				cg.newVect(wasm.f64.const(4.2)),
				cg.newVect(Vect.newInt(wasm.i64.const(42n))),
			], ([
				Vect.newInt(wasm.i64.const(42n)),
				Vect.newNat(wasm.i64.const(42n)),
				Vect.newFloat(wasm.f64.const(4.2)),
				Vect.newInt(wasm.i64.const(42n)),
			]));
		});
	});


	test.suite('#newProperty', () => {
		test.test('returns `unreachable` arg.', () => {
			assertEqualBins(
				cg.newProperty(0x10n, wasm.unreachable()),
				wasm.unreachable(),
			);
		});
		test.test('returns `(struct.new $Property)`.', () => {
			assertEqualBins([
				cg.newProperty(0x102n, genConst(cg)),
				cg.newProperty(0x103n, genConst(cg, 42n)),
				cg.newProperty(0x105n, genConst(cg, 4.2)),
			], ([
				[0x102n, genConst(cg)],
				[0x103n, genConst(cg, 42n)],
				[0x105n, genConst(cg, 4.2)],
			] as const).map(([id, code]) => wasm.struct.new([
				wasm.i64.const(id),
				code,
			], cg.vm.heaptype.Property)));
		});
	});


	test.suite('#codegen*', () => {
		test.test('empty `#codegenString`.', () => {
			assertEqualBins(
				cg.codegenString(),
				wasm.array.new_fixed(cg.vm.heaptype.String, []),
			);
		});
		test.test('`#codegenTuple` returns (array.new_fixed).', () => {
			const codeunits = [0x68, 0x65, 0x6c, 0x6c, 0x6f] as const; // 'hello' in UTF-8
			return assertEqualBins(
				cg.codegenString(codeunits.map((c) => wasm.i32.const(c))),
				wasm.array.new_fixed(cg.vm.heaptype.String, codeunits.map((c) => wasm.i32.const(c))),
			);
		});
		test.test('empty `#codegenTuple`.', () => {
			assertEqualBins(
				cg.codegenTuple(),
				wasm.array.new_fixed(cg.vm.heaptype.Tuple, []),
			);
		});
		test.test('`#codegenTuple` returns (array.new_fixed).', () => {
			assertEqualBins(
				cg.codegenTuple([
					genConst(cg, true),
					genConst(cg, 42n),
				]),
				wasm.array.new_fixed(cg.vm.heaptype.Tuple, [
					genConst(cg, true),
					genConst(cg, 42n),
				]),
			);
		});
		test.test('empty `#codegenRecord`.', () => {
			assertEqualBins(
				cg.codegenRecord(),
				wasm.array.new_fixed(cg.vm.heaptype.Record, []),
			);
		});
		test.test('`#codegenRecord` returns (array.new_fixed).', () => {
			assertEqualBins(
				cg.codegenRecord(new Map([
					[0x100n, cg.newProperty(0x100n, genConst(cg, true))],
					[0x101n, cg.newProperty(0x101n, genConst(cg, 42n))],
					[0x102n, cg.newProperty(0x102n, genConst(cg, 4.2))],
				])),
				wasm.array.new_fixed(cg.vm.heaptype.Record, [
					cg.newProperty(0x102n, genConst(cg, 4.2)),
					cg.newProperty(0x100n, genConst(cg, true)),
					cg.newProperty(0x101n, genConst(cg, 42n)),
				]),
			);
		});
		test.test('empty `#codegenList`.', () => {
			assertEqualBins(
				cg.codegenList(),
				wasm.struct.new([
					wasm.i32.const(0),
					wasm.array.new_default(cg.vm.heaptype.ListArray, wasm.i32.const(8)),
				], cg.vm.heaptype.List),
			);
		});
		test.test('`#codegenList` returns (struct.new) with id, count, and internal array.', () => {
			assertEqualBins(
				cg.codegenList([
					genConst(cg, 1.1),
					genConst(cg, 2.2),
					genConst(cg, 3.3),
				]),
				wasm.struct.new([
					wasm.i32.const(3),
					wasm.array.new_fixed(
						cg.vm.heaptype.ListArray,
						[
							genConst(cg, 1.1),
							genConst(cg, 2.2),
							genConst(cg, 3.3),
							...repeat(wasm.ref.null(cg.vm.heaptype.Value), 5),
						],
					),
				], cg.vm.heaptype.List),
			);
		});
		test.test('empty `#codegenDict`.', () => {
			assertEqualBins(
				cg.codegenDict(),
				wasm.struct.new([
					wasm.i32.const(0),
					wasm.array.new_default(cg.vm.heaptype.DictArray, wasm.i32.const(8)),
				], cg.vm.heaptype.Dict),
			);
		});
		test.test('`#codegenDict` (struct.new) with id, count, and internal array.', () => {
			assertEqualBins(
				cg.codegenDict(new Map([
					[0x106n, cg.newProperty(0x106n, genConst(cg, 1.1))],
					[0x107n, cg.newProperty(0x107n, genConst(cg, 2.2))],
					[0x108n, cg.newProperty(0x108n, genConst(cg, 3.3))],
					[0x109n, cg.newProperty(0x109n, genConst(cg, 4.4))],
					[0x10an, cg.newProperty(0x10an, genConst(cg, 5.5))],
				])),
				wasm.struct.new([
					wasm.i32.const(5),
					wasm.array.new_fixed(
						cg.vm.heaptype.DictArray,
						[
							cg.newProperty(0x108n, genConst(cg, 3.3)),
							cg.newProperty(0x109n, genConst(cg, 4.4)),
							cg.newProperty(0x10an, genConst(cg, 5.5)),
							...repeat(wasm.ref.null(cg.vm.heaptype.Property), 3),
							cg.newProperty(0x106n, genConst(cg, 1.1)),
							cg.newProperty(0x107n, genConst(cg, 2.2)),
						],
					),
				], cg.vm.heaptype.Dict),
			);
		});
		test.test('empty `#codegenSet`.', () => {
			assertEqualBins(
				cg.codegenSet(),
				new CodeGenerator().codegenMap(),
			);
		});
		test.test('`#codegenSet` returns the result of calling `#codegenMap`.', () => {
			assertEqualBins(
				cg.codegenSet([
					genConst(cg, 1.1),
					genConst(cg, 2.2),
					genConst(cg, 3.3),
					genConst(cg, 4.4),
					genConst(cg, 5.5),
				]),
				new CodeGenerator().codegenMap(new Map([
					[genConst(cg, 1.1), genConst(cg)],
					[genConst(cg, 2.2), genConst(cg)],
					[genConst(cg, 3.3), genConst(cg)],
					[genConst(cg, 4.4), genConst(cg)],
					[genConst(cg, 5.5), genConst(cg)],
				])),
			);
		});
		test.test('empty `#codegenMap`.', () => {
			assertEqualBins(
				cg.codegenMap(),
				wasm.struct.new([
					wasm.i32.const(0),
					wasm.array.new_default(cg.vm.heaptype.MapArray, wasm.i32.const(8)),
				], cg.vm.heaptype.Map),
			);
		});
		test.test('`#codegenMap` (block) containing (struct.new) with id, count, and internal array, with (call $Map.set).', () => {
			const {Map: VmMap} = cg.vm;
			const map_get: binaryen.ExpressionRef = wasm.local.get(0, cg.vm.reftype.Map);
			return assertEqualBins(
				cg.codegenMap(new Map([
					[genConst(cg, 10n), genConst(cg, 1.1)],
					[genConst(cg, 20n), genConst(cg, 2.2)],
					[genConst(cg, 30n), genConst(cg, 3.3)],
					[genConst(cg, 40n), genConst(cg, 4.4)],
					[genConst(cg, 50n), genConst(cg, 5.5)],
				])),
				wasm.block(null, [
					wasm.local.set(0, wasm.struct.new([
						wasm.i32.const(5),
						wasm.array.new_default(cg.vm.heaptype.MapArray, wasm.i32.const(8)),
					], cg.vm.heaptype.Map)),
					VmMap.set(map_get, genConst(cg, 10n), genConst(cg, 1.1)),
					VmMap.set(map_get, genConst(cg, 20n), genConst(cg, 2.2)),
					VmMap.set(map_get, genConst(cg, 30n), genConst(cg, 3.3)),
					VmMap.set(map_get, genConst(cg, 40n), genConst(cg, 4.4)),
					VmMap.set(map_get, genConst(cg, 50n), genConst(cg, 5.5)),
					map_get,
				], cg.vm.reftype.Map),
			);
		});

		test.suite('#codegenClosure', () => {
			test.test('empty function.', () => {
				const builder = new Builder();
				builder.terminateBlock(new OP.EndProgram());

				const closure: binaryen.ExpressionRef /* (ref $Closure) */ = cg.codegenClosure(3n, [], [], builder);
				const wasm_func = new binaryen.Module.Function(cg.mod.functions.get('func-0'));

				assertEqualBins(
					wasm_func.body,
					wasm.block(null, [
						wasm.block(null, []),
					]),
				);
				return assertEqualBins(
					closure,
					wasm.struct.new([
						wasm.i32.const(3),
						wasm.ref.null(cg.vm.heaptype.Tuple),
						// @ts-expect-error --- `binaren.Module.Function#type` needs updating
						wasm.ref.func('func-0', wasm_func.type),
					], cg.vm.heaptype.Closure),
				);
			});
			test.test('with captures and params.', () => {
				const builder = new Builder();
				builder.terminateBlock(new OP.EndProgram());

				const closure: binaryen.ExpressionRef /* (ref $Closure) */ = cg.codegenClosure(4n, [genConst(cg, 5n)], [new OP.Const(VALUE.INT_1)], builder);
				const wasm_func = new binaryen.Module.Function(cg.mod.functions.get('func-0'));

				const {reftype, reftypeNull} = cg.vm;
				assertEqualBins(
					wasm_func.body,
					wasm.block(null, [
						wasm.if(
							wasm.i32.eqz(wasm.ref.is_null(wasm.local.get(1, reftype.Params))),
							wasm.if(
								wasm.ref.is_null(wasm.array.get(wasm.local.get(1, reftype.Params), wasm.i32.const(0), reftypeNull.Value)),
								wasm.array.set(wasm.local.get(1, reftype.Params), wasm.i32.const(0), genConst(cg, 1n)),
							),
						),
						wasm.block(null, [
							wasm.block(null, []),
						]),
					]),
				);
				return assertEqualBins(
					closure,
					wasm.struct.new([
						wasm.i32.const(4),
						cg.codegenTuple([genConst(cg, 5n)]),
						// @ts-expect-error --- `binaren.Module.Function#type` needs updating
						wasm.ref.func('func-0', wasm_func.type),
					], cg.vm.heaptype.Closure),
				);
			});
		});

		test.test('#codegenException', () => {
			const message:   binaryen.ExpressionRef /* (ref $Cpl-String) */ = wasm.ref.cast(genConst(cg, 'message'), cg.vm.reftype.CplString);
			const expected1: binaryen.ExpressionRef /* (ref $Exception) */  = wasm.struct.new([
				cg.vm.Class.EXCEPTION,
				wasm.ref.null(cg.vm.heaptype.Dict),
				cg.vm.Object.ctrPlusPlus(),
				message,
				wasm.ref.null(cg.vm.heaptype.Exception),
			], cg.vm.heaptype.Exception);
			assertEqualBins(
				cg.codegenException(message),
				expected1,
			);
			return assertEqualBins(
				cg.codegenException(message, expected1),
				wasm.struct.new([
					cg.vm.Class.EXCEPTION,
					wasm.ref.null(cg.vm.heaptype.Dict),
					cg.vm.Object.ctrPlusPlus(),
					message,
					expected1,
				], cg.vm.heaptype.Exception),
			);
		});

		test.test('#codegenMaybe', () => {
			assertEqualBins(
				cg.codegenMaybe(),
				wasm.struct.new([
					cg.vm.Class.NONE,
					wasm.ref.null(cg.vm.heaptype.Dict),
					cg.vm.Object.ctrPlusPlus(),
					wasm.ref.null(cg.vm.heaptype.Value),
				], cg.vm.heaptype.Maybe),
			);
			return assertEqualBins(
				cg.codegenMaybe(genConst(cg, 42)),
				wasm.struct.new([
					cg.vm.Class.SOME,
					wasm.ref.null(cg.vm.heaptype.Dict),
					cg.vm.Object.ctrPlusPlus(),
					genConst(cg, 42),
				], cg.vm.heaptype.Maybe),
			);
		});

		test.test('#codegenResult', () => {
			const excp:  binaryen.ExpressionRef /* (ref $Exception) */ = cg.codegenException(wasm.ref.cast(genConst(cg, 'message'), cg.vm.reftype.CplString));
			const value: binaryen.ExpressionRef /* (ref $Value) */     = genConst(cg, 42);
			assertEqualBins(
				cg.codegenResult(false, excp),
				wasm.struct.new([
					cg.vm.Class.FAIL,
					wasm.ref.null(cg.vm.heaptype.Dict),
					cg.vm.Object.ctrPlusPlus(),
					wasm.ref.null(cg.vm.heaptype.Value),
					excp,
				], cg.vm.heaptype.Result),
			);
			return assertEqualBins(
				cg.codegenResult(true, value),
				wasm.struct.new([
					cg.vm.Class.OK,
					wasm.ref.null(cg.vm.heaptype.Dict),
					cg.vm.Object.ctrPlusPlus(),
					value,
					wasm.ref.null(cg.vm.heaptype.Exception),
				], cg.vm.heaptype.Result),
			);
		});

		test.test('Records: hashing collisions are resolved in source order.', () => {
			`{
				% sym  | id  | mod 3
				% ---- | --- | ----
				@b;    % 256 % 1
				@c;    % 257 % 2
				@a;    % 258 % 0
				@bb;   % 259 % 1
				@cc;   % 260 % 2
				@aa;   % 261 % 0
				@bbb;  % 262 % 1
				@ccc;  % 263 % 2
				@aaa;  % 264 % 0
				(a= 42, aa= false, b= 4.2); % (258, 261, 256)
				%%
					(???,         ???,         ???)
					(258,         ???,         ???)
					(258 & 261->, ???,         ???)
					(258,         261,         ???)
					(258,         261 & 256->, ???)
					(258,         261,         256) % (a, aa, b)
				%%
				(aa= true, c= null, a= 42); % (261, 257, 258)
				%%
					(???,         ???,         ???)
					(261,         ???,         ???)
					(261,         ???,         257)
					(261 & 258->, ???,         257)
					(261,         258,         257) % (aa, a, c)
				%%
				(b= 42, bb= 4.2, bbb= null); % (256, 259, 262)
				%%
					(???,         256,         ???)
					(???,         256 & 259->, ???)
					(???,         256,         259)
					(???,         256 & 262->, 259)
					(???,         256,         259 & 262->)
					(262,         256,         259)         % (bbb, b, bb)
				%%
			}`;
			return assertEqualBins(
				[new Map([
					// (a= 42, aa= false, b= 4.2); % (258, 261, 256)
					[258n, cg.newProperty(258n, genConst(cg, 42n))],
					[261n, cg.newProperty(261n, genConst(cg, false))],
					[256n, cg.newProperty(256n, genConst(cg, 4.2))],
				]), new Map([
					// (aa= true, c= null, a= 42); % (261, 257, 258)
					[261n, cg.newProperty(261n, genConst(cg, true))],
					[257n, cg.newProperty(257n, genConst(cg))],
					[258n, cg.newProperty(258n, genConst(cg, 42n))],
				]), new Map([
					// (b= 42, bb= 4.2, bbb= null); % (256, 259, 262)
					[256n, cg.newProperty(256n, genConst(cg, 42n))],
					[259n, cg.newProperty(259n, genConst(cg, 4.2))],
					[262n, cg.newProperty(262n, genConst(cg))],
				])].map((props) => cg.codegenRecord(props)),
				[[
					// (258,         261,         256) % (a, aa, b)
					cg.newProperty(258n, genConst(cg, 42n)),
					cg.newProperty(261n, genConst(cg, false)),
					cg.newProperty(256n, genConst(cg, 4.2)),
				], [
					// (261,         258,         257) % (aa, a, c)
					cg.newProperty(261n, genConst(cg, true)),
					cg.newProperty(258n, genConst(cg, 42n)),
					cg.newProperty(257n, genConst(cg)),
				], [
					// (262,         256,         259)         % (bbb, b, bb)
					cg.newProperty(262n, genConst(cg)),
					cg.newProperty(256n, genConst(cg, 42n)),
					cg.newProperty(259n, genConst(cg, 4.2)),
				]].map((entries) => wasm.array.new_fixed(cg.vm.heaptype.Record, entries)),
			);
		});

		test.test('Dicts: hashing collisions are resolved in source order.', () => {
			`{
				% sym  | id  | mod 8
				% ---- | --- | ----
				@b;    % 256 % 0
				@c;    % 257 % 1
				@a;    % 258 % 2
				@bb;   % 259 % 3
				@cc;   % 260 % 4
				@aa;   % 261 % 5
				@bbb;  % 262 % 6
				@ccc;  % 263 % 7
				@aaa;  % 264 % 0
				[a= 42, aa= false, b= 4.2]; % (258, 261, 256)
				%%
					(???,         ???,         ???,         ???,         ???,         ???,         ???,         ???)
					(???,         ???,         258,         ???,         ???,         ???,         ???,         ???)
					(???,         ???,         258,         ???,         ???,         261,         ???,         ???)
					(256,         ???,         258,         ???,         ???,         261,         ???,         ???) % (b, -, a, -, -, aa, -, -)
				%%
				[aa= true, c= null, a= 42]; % (261, 257, 258)
				%%
					(???,         ???,         ???,         ???,         ???,         ???,         ???,         ???)
					(???,         ???,         ???,         ???,         ???,         261,         ???,         ???)
					(???,         257,         ???,         ???,         ???,         261,         ???,         ???)
					(???,         257,         258,         ???,         ???,         261,         ???,         ???) % (-, c, a, -, -, aa, -, -)
				%%
				[b= 42, c= 4.2, aaa= null]; % (256, 257, 264)
				%%
					(???,         ???,         ???,         ???,         ???,         ???,         ???,         ???)
					(256,         ???,         ???,         ???,         ???,         ???,         ???,         ???)
					(256,         257,         ???,         ???,         ???,         ???,         ???,         ???)
					(256 & 264->, 257,         ???,         ???,         ???,         ???,         ???,         ???)
					(256,         257 & 264->, ???,         ???,         ???,         ???,         ???,         ???)
					(256,         257,         264,         ???,         ???,         ???,         ???,         ???) % (b, c, aaa, -, -, -, -, -)
				%%
			}`;
			const WASM_NULL: binaryen.ExpressionRef = wasm.ref.null(cg.vm.heaptype.Property);
			return assertEqualBins(
				[new Map([
					// [a= 42, aa= false, b= 4.2]; % (258, 261, 256)
					[258n, cg.newProperty(258n, genConst(cg, 42n))],
					[261n, cg.newProperty(261n, genConst(cg, false))],
					[256n, cg.newProperty(256n, genConst(cg, 4.2))],
				]), new Map([
					// [aa= true, c= null, a= 42]; % (261, 257, 258)
					[261n, cg.newProperty(261n, genConst(cg, true))],
					[257n, cg.newProperty(257n, genConst(cg))],
					[258n, cg.newProperty(258n, genConst(cg, 42n))],
				]), new Map([
					// [b= 42, c= 4.2, aaa= null]; % (256, 257, 264)
					[256n, cg.newProperty(256n, genConst(cg, 42n))],
					[257n, cg.newProperty(257n, genConst(cg, 4.2))],
					[264n, cg.newProperty(264n, genConst(cg))],
				])].map((props) => cg.codegenDict(props)),
				[[
					// (256,         ???,         258,         ???,         ???,         261,         ???,         ???) % (b, -, a, -, -, aa, -, -)
					cg.newProperty(256n, genConst(cg, 4.2)),
					WASM_NULL,
					cg.newProperty(258n, genConst(cg, 42n)),
					WASM_NULL,
					WASM_NULL,
					cg.newProperty(261n, genConst(cg, false)),
					WASM_NULL,
					WASM_NULL,
				], [
					// (???,         257,         258,         ???,         ???,         261,         ???,         ???) % (-, c, a, -, -, aa, -, -)
					WASM_NULL,
					cg.newProperty(257n, genConst(cg)),
					cg.newProperty(258n, genConst(cg, 42n)),
					WASM_NULL,
					WASM_NULL,
					cg.newProperty(261n, genConst(cg, true)),
					WASM_NULL,
					WASM_NULL,
				], [
					// (256,         257,         264,         ???,         ???,         ???,         ???,         ???) % (b, c, aaa, -, -, -, -, -)
					cg.newProperty(256n, genConst(cg, 42n)),
					cg.newProperty(257n, genConst(cg, 4.2)),
					cg.newProperty(264n, genConst(cg)),
					WASM_NULL,
					WASM_NULL,
					WASM_NULL,
					WASM_NULL,
					WASM_NULL,
				]].map((entries) => wasm.struct.new([
					wasm.i32.const(3),
					wasm.array.new_fixed(cg.vm.heaptype.DictArray, entries),
				], cg.vm.heaptype.Dict)),
			);
		});
	});
});
