import {SymbolSchemaVar} from '../../validator/index.ts';
import type {TYPE} from '../../typer/index.ts';
import {
	type Temp,
	builder_symbol_name,
} from '../Builder.ts';
import {VarScope} from './utils-public.ts';
import {OpCode} from './Opcode.ts';
import {Instruction} from './Instruction.ts';
import type {Value} from './Value.ts';



/** Write a value to a variable/local. */
class OpSet extends Instruction {
	public readonly targetName: string;
	public readonly targetType: TYPE.Type;


	public constructor(scope: VarScope.LOCAL | VarScope.GLOBAL, target: SymbolSchemaVar | Temp, value: Value);
	public constructor(scope: VarScope.PARAM | VarScope.CAPT, target: SymbolSchemaVar | Temp, value: Value, index: bigint);
	public constructor(
		public readonly scope:  VarScope,
		public readonly target: SymbolSchemaVar | Temp,
		public readonly value:  Value,
		public readonly index?: bigint,
	) {
		super(new Map<typeof scope, OpCode>([
			[VarScope.LOCAL,  OpCode.LOCAL_SET],
			[VarScope.PARAM,  OpCode.PARAM_SET],
			[VarScope.CAPT,   OpCode.CAPT_SET],
			[VarScope.GLOBAL, OpCode.GLOBAL_SET],
		]).get(scope)!);
		this.targetName = builder_symbol_name(target);
		this.targetType = this.target instanceof SymbolSchemaVar ? this.target.irType : this.target.type;
	}

	public override toString(): string {
		return super.toString(this.targetName, this.value);
	}
}
export {OpSet as Set};
