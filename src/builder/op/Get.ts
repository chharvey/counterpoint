import {
	SymbolSchemaVar,
} from '../../validator/index.ts';
import {
	type BuilderSymbol,
	builder_symbol_name,
} from '../Builder.ts';
import {GetName} from './utils-public.ts';
import {OpCode} from './Opcode.ts';
import {ValueTac} from './ValueTac.ts';



/** Read the value of a variable/local. */
export class Get extends ValueTac {
	public readonly targetName: string;


	public constructor(name: GetName.LOCAL | GetName.GLOBAL, target: BuilderSymbol);
	public constructor(name: GetName.PARAM | GetName.CAPT, target: BuilderSymbol, index: bigint);
	public constructor(
		public readonly name:   GetName,
		public readonly target: BuilderSymbol,
		public readonly index?: bigint,
	) {
		super(new Map<typeof name, OpCode>([
			[GetName.LOCAL,  OpCode.LOCAL_GET],
			[GetName.PARAM,  OpCode.PARAM_GET],
			[GetName.CAPT,   OpCode.CAPT_GET],
			[GetName.GLOBAL, OpCode.GLOBAL_GET],
		]).get(name)!, target instanceof SymbolSchemaVar ? target.irType : target.type);
		this.targetName = builder_symbol_name(this.target);
	}


	public override toString(): string {
		return super.toString(this.targetName);
	}

	public override asTac(): this {
		return this;
	}
}
