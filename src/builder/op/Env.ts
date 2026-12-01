import type {TYPE} from '../../typer/index.ts';
import {OpCode} from './Opcode.ts';
import type {Value} from './Value.ts';
import {ValueTac} from './ValueTac.ts';
import {Instruction} from './Instruction.ts';



/** Pop a value from the top of the environment stack. */
export class EnvPop extends ValueTac {
	public constructor(typ: TYPE.Type) {
		super(OpCode.ENV_POP, typ);
	}
}



/** Read a value from an index in the environment stack. */
export class EnvGet extends ValueTac {
	public constructor(
		private readonly index: bigint,
		typ: TYPE.Type,
	) {
		super(OpCode.ENV_GET, typ);
	}


	public override toString(): string {
		return super.toString(this.index);
	}
}



/** Push a value to the top of the environment stack. */
export class EnvPush extends Instruction {
	public constructor(private readonly value: Value) {
		super(OpCode.ENV_PUSH);
	}


	public override toString(): string {
		return super.toString(this.value);
	}
}



/** Write a value to an index in the environment stack. */
export class EnvSet extends Instruction {
	public constructor(
		private readonly index: bigint,
		private readonly value: Value,
	) {
		super(OpCode.ENV_SET);
	}


	public override toString(): string {
		return super.toString(this.index, this.value);
	}
}
