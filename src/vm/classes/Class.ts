import type * as binaryen from 'binaryen.ts';
import {memoizeGetter} from '../../lib/index.ts';
import type {VirtualMachine} from '../VirtualMachine.ts';
import type {
	FuncImportData,
	HasFuncData,
} from './HasFuncData.ts';



/** Namespace for fields and methods of `$Class`. */
class VmClass implements HasFuncData {
	public constructor(private readonly vm: VirtualMachine) {}


	/** @implements HasFuncData */
	@memoizeGetter
	public get funcImportDataMap(): ReadonlyMap<string, FuncImportData> {
		return new Map<string, FuncImportData>([]);
	}

	/** The Counterpoint class `Class`.     */ public get CLASS():     binaryen.ExpressionRef /* (ref $Class) */ { return this.vm.wasm.global.get('Class.CLASS',     this.vm.reftype.Class); }
	/** The Counterpoint class `Null`.      */ public get NULL():      binaryen.ExpressionRef /* (ref $Class) */ { return this.vm.wasm.global.get('Class.NULL',      this.vm.reftype.Class); }
	/** The Counterpoint class `Boolean`.   */ public get BOOLEAN():   binaryen.ExpressionRef /* (ref $Class) */ { return this.vm.wasm.global.get('Class.BOOLEAN',   this.vm.reftype.Class); }
	/** The Counterpoint class `Symbol`.    */ public get SYMBOL():    binaryen.ExpressionRef /* (ref $Class) */ { return this.vm.wasm.global.get('Class.SYMBOL',    this.vm.reftype.Class); }
	/** The Counterpoint class `Integer`.   */ public get INTEGER():   binaryen.ExpressionRef /* (ref $Class) */ { return this.vm.wasm.global.get('Class.INTEGER',   this.vm.reftype.Class); }
	/** The Counterpoint class `Natural`.   */ public get NATURAL():   binaryen.ExpressionRef /* (ref $Class) */ { return this.vm.wasm.global.get('Class.NATURAL',   this.vm.reftype.Class); }
	/** The Counterpoint class `Float`.     */ public get FLOAT():     binaryen.ExpressionRef /* (ref $Class) */ { return this.vm.wasm.global.get('Class.FLOAT',     this.vm.reftype.Class); }
	/** The Counterpoint class `String`.    */ public get STRING():    binaryen.ExpressionRef /* (ref $Class) */ { return this.vm.wasm.global.get('Class.STRING',    this.vm.reftype.Class); }
	/** The Counterpoint class `Object`.    */ public get OBJECT():    binaryen.ExpressionRef /* (ref $Class) */ { return this.vm.wasm.global.get('Class.OBJECT',    this.vm.reftype.Class); }
	/** The Counterpoint class `List`.      */ public get LIST():      binaryen.ExpressionRef /* (ref $Class) */ { return this.vm.wasm.global.get('Class.LIST',      this.vm.reftype.Class); }
	/** The Counterpoint class `Dict`.      */ public get DICT():      binaryen.ExpressionRef /* (ref $Class) */ { return this.vm.wasm.global.get('Class.DICT',      this.vm.reftype.Class); }
	/** The Counterpoint class `Set`.       */ public get SET():       binaryen.ExpressionRef /* (ref $Class) */ { return this.vm.wasm.global.get('Class.SET',       this.vm.reftype.Class); }
	/** The Counterpoint class `Map`.       */ public get MAP():       binaryen.ExpressionRef /* (ref $Class) */ { return this.vm.wasm.global.get('Class.MAP',       this.vm.reftype.Class); }
	/** The Counterpoint class `Exception`. */ public get EXCEPTION(): binaryen.ExpressionRef /* (ref $Class) */ { return this.vm.wasm.global.get('Class.EXCEPTION', this.vm.reftype.Class); }
	/** The Counterpoint class `Maybe`.     */ public get MAYBE():     binaryen.ExpressionRef /* (ref $Class) */ { return this.vm.wasm.global.get('Class.MAYBE',     this.vm.reftype.Class); }
	/** The Counterpoint class `None`.      */ public get NONE():      binaryen.ExpressionRef /* (ref $Class) */ { return this.vm.wasm.global.get('Class.NONE',      this.vm.reftype.Class); }
	/** The Counterpoint class `Some`.      */ public get SOME():      binaryen.ExpressionRef /* (ref $Class) */ { return this.vm.wasm.global.get('Class.SOME',      this.vm.reftype.Class); }
	/** The Counterpoint class `Result`.    */ public get RESULT():    binaryen.ExpressionRef /* (ref $Class) */ { return this.vm.wasm.global.get('Class.RESULT',    this.vm.reftype.Class); }
	/** The Counterpoint class `Fail`.      */ public get FAIL():      binaryen.ExpressionRef /* (ref $Class) */ { return this.vm.wasm.global.get('Class.FAIL',      this.vm.reftype.Class); }
	/** The Counterpoint class `Ok`.        */ public get OK():        binaryen.ExpressionRef /* (ref $Class) */ { return this.vm.wasm.global.get('Class.OK',        this.vm.reftype.Class); }
	/** The Counterpoint class `Function`.  */ public get FUNCTION():  binaryen.ExpressionRef /* (ref $Class) */ { return this.vm.wasm.global.get('Class.FUNCTION',  this.vm.reftype.Class); }

	/**
	 * The abstract superclass of all data (non-reference) classes.
	 * There is no “`Data`” class exposed at the language level.
	 */
	private get DATA(): binaryen.ExpressionRef /* (ref $Class) */ {
		return this.vm.wasm.global.get('Class.DATA', this.vm.reftype.Class);
	}
}
export {VmClass as Class};
