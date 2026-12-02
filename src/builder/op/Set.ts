import {SymbolSchemaVar} from '../../validator/index.ts';
import type {TYPE} from '../../typer/index.ts';
import {
	type Temp,
	builder_symbol_name,
} from '../Builder.ts';
import {OpCode} from './Opcode.ts';
import {Instruction} from './Instruction.ts';
import type {Value} from './Value.ts';



/** Write a value to a variable/local. */
class OpSet extends Instruction {
	public readonly targetName: string;
	public readonly targetType: TYPE.Type;


	public constructor(
		public readonly target: SymbolSchemaVar | Temp,
		public readonly value:  Value,
	) {
		super(OpCode.LOCAL_SET);
		this.targetName = builder_symbol_name(target);
		this.targetType = this.target instanceof SymbolSchemaVar ? this.target.irType : this.target.type;
	}

	public override toString(): string {
		return super.toString(this.targetName, this.value);
	}
}
export {OpSet as Set};
