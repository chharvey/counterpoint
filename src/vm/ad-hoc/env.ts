import * as binaryen from 'binaryen.ts';
import type {VirtualMachine} from '../VirtualMachine.ts';
import type {FuncImportData} from '../classes/HasFuncData.ts';



/** Environment stack methods. */
// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
export function env(vm: VirtualMachine) {
	let func_import_memo: ReadonlyMap<string, FuncImportData> | null = null;

	return {
		get funcImportDataMap(): ReadonlyMap<string, FuncImportData> {
			const {reftype, reftypeNull} = vm;
			func_import_memo ??= new Map<string, FuncImportData>([
				['ENV::push', {name: 'ENV:push', param: reftype.Value,                                           result: binaryen.Type.none}],
				['ENV::pop',  {name: 'ENV:pop',  param: binaryen.Type.none,                                      result: reftype.Value}],
				['ENV::peek', {name: 'ENV:peek', param: binaryen.Type.none,                                      result: reftypeNull.Value}],
				['ENV::get',  {name: 'ENV:get',  param: binaryen.Type.i32,                                       result: reftype.Value}],
				['ENV::set',  {name: 'ENV:set',  param: binaryen.createType([binaryen.Type.i32, reftype.Value]), result: binaryen.Type.none}],
			]);
			return func_import_memo;
		},


		/** Push a variable to the environment stack. */
		push: (value: binaryen.ExpressionRef /* (ref $Value) */): binaryen.ExpressionRef /* void */ => (
			vm.mod.wasm.call('ENV:push', [value], binaryen.Type.none)
		),

		/** Pop a variable from the environment stack. Traps if the stack is empty. */
		pop: (): binaryen.ExpressionRef /* (ref $Value) */ => (
			vm.mod.wasm.call('ENV:pop', [], vm.reftype.Value)
		),

		/** Look at the variable at the top of the environment stack without popping. Returns `(ref.null $Value)` if the stack is empty. */
		peek: (): binaryen.ExpressionRef /* (ref null $Value) */ => (
			vm.mod.wasm.call('ENV:peek', [], vm.reftypeNull.Value)
		),

		/** Get the value of a variable in the environment stack. Traps if the variable does not exist. */
		get: (index: binaryen.ExpressionRef /* i32 */): binaryen.ExpressionRef /* (ref $Value) */ => (
			vm.mod.wasm.call('ENV:get', [index], vm.reftype.Value)
		),

		/** Reassign a new value to a variable in the environment stack. Traps if the variable does not exist. */
		set: (index: binaryen.ExpressionRef /* i32 */, value: binaryen.ExpressionRef /* (ref $Value) */): binaryen.ExpressionRef /* void */ => (
			vm.mod.wasm.call('ENV:set', [index, value], binaryen.Type.none)
		),
	} as const;
}
