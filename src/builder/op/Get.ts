import {TYPE} from '../../typer/index.ts';
import {
	SymbolSchemaVar,
} from '../../validator/index.ts';
import {
	type BuilderSymbol,
	builder_symbol_name,
} from '../Builder.ts';
import {VarScope} from './utils-public.ts';
import {OpCode} from './Opcode.ts';
import {ValueTac} from './ValueTac.ts';



/** Read the value of a variable/local. */
export class Get extends ValueTac {
	public readonly targetName: string;


	public constructor(scope: VarScope.LOCAL | VarScope.GLOBAL, target: BuilderSymbol);
	public constructor(scope: VarScope.PARAM, target: BuilderSymbol, index: bigint, check_if_absent?: true);
	public constructor(scope: VarScope.CAPT, target: BuilderSymbol, index: bigint);
	public constructor(
		public readonly scope:         VarScope,
		public readonly target:        BuilderSymbol,
		public readonly index?:        bigint,
		public readonly checkIfAbsent: boolean = false,
	) {
		if (checkIfAbsent) {
			super(OpCode.PARAM_ABSENT, TYPE.BOOL);
		} else {
			super(new Map<typeof scope, OpCode>([
				[VarScope.LOCAL,  OpCode.LOCAL_GET],
				[VarScope.PARAM,  OpCode.PARAM_GET],
				[VarScope.CAPT,   OpCode.CAPT_GET],
				[VarScope.GLOBAL, OpCode.GLOBAL_GET],
			]).get(scope)!, target instanceof SymbolSchemaVar ? target.irType : target.type);
		}
		this.targetName = builder_symbol_name(this.target);
	}


	public override toString(): string {
		return super.toString(this.targetName);
	}

	public override asTac(): this {
		return this;
	}
}
