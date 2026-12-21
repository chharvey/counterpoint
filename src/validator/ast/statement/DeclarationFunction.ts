import {
	Builder,
} from '../../../index.ts';
import {
	assert_instanceof,
	memoizeGetter,
} from '../../../lib/index.ts';
import {
	type CplConfig,
	CONFIG_DEFAULT,
} from '../../../core/index.ts';
import type {Serializable} from '../../../parser/index.ts';
import type {SyntaxNodeType} from '../../utils-private.ts';
import {Validator} from '../../Validator.ts';
import {
	type Functionlike,
	new_empty_lexical_scope,
} from '../Functionlike.ts';
import type {ParameterGeneric} from '../ParameterGeneric.ts';
import type {ParameterFunction} from '../ParameterFunction.ts';
import type {Capture} from '../Capture.ts';
import type {Block} from '../Block.ts';
import type * as AST_TYPE from '../type/index.ts';
import {Statement} from './Statement.ts';



export class DeclarationFunction extends Statement implements Functionlike {
	public static override fromSource(src: string, config: CplConfig = CONFIG_DEFAULT): DeclarationFunction {
		const statement: Statement = Statement.fromSource(src, config);
		assert_instanceof(statement, DeclarationFunction);
		return statement;
	}


	public readonly id?: bigint;


	public constructor(
		start_node: SyntaxNodeType<'declaration_function'>,
		public readonly identifier: Serializable | null,
		public readonly paramsGen:  readonly ParameterGeneric[],
		public readonly paramsFunc: readonly ParameterFunction[],
		public readonly captures:   readonly Capture[],
		public readonly returnType: AST_TYPE.Type | null,
		public readonly block:      Block,
	) {
		super(start_node, {}, [...paramsGen, ...paramsFunc, ...captures, ...(returnType ? [returnType] : []), block]);
		if (this.identifier) {
			this.id = Validator.cookTokenIdentifier(this.identifier.source);
		}
	}


	@memoizeGetter
	public override get validator(): Validator {
		return new_empty_lexical_scope(this);
	}

	@memoizeGetter
	public override get builder(): Builder {
		return new Builder(super.builder);
	}

	/** @implements Functionlike */
	@memoizeGetter
	public get enclosingValidator(): Validator {
		return this.parent!.validator;
	}
}
