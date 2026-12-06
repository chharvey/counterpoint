import type * as binaryen from 'binaryen.ts';
import {memoizeGetter} from '../../lib/index.ts';
import type {VirtualMachine} from '../VirtualMachine.ts';
import type {
	FuncImportData,
	HasFuncData,
} from './HasFuncData.ts';



/** Namespace for fields and methods of `$Case`. */
export class Case implements HasFuncData {
	public constructor(private readonly vm: VirtualMachine) {}


	/** @implements HasFuncData */
	@memoizeGetter
	public get funcImportDataMap(): ReadonlyMap<string, FuncImportData> {
		return new Map<string, FuncImportData>([]);
	}


	/**
	 * A Case “tombstone” represents a deletion in a Map.
	 *
	 * Case tombstones are used when deleting Map entries so as not to break linear probing chains.
	 * They may be returned when looking up an antecedent for which an entry has since been deleted.
	 * Application code should treat tombstones as non-entries —
	 * they should be treated the same as null when getting, and should be replaced when setting.
	 *
	 * To test whether a case is a tombstone, use `(ref.eq)` with the global `$Case.TOMBSTONE` value.
	 *
	 * Case tombstones contribute to the load factor of a Map:
	 * they are counted when determining when a Map’s array should be grown or shrunk.
	 * When growing/shrinking an array, tombstones are not copied over to the new array.
	 */
	public get TOMBSTONE(): binaryen.ExpressionRef /* (ref $Case) */ {
		return this.vm.mod.wasm.global.get('Case.TOMBSTONE', this.vm.reftype.Case);
	}
}
