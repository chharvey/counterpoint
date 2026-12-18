import type {Serializable} from '../../parser/index.ts';
import type {SyntaxNodeFamily} from '../utils-private.ts';
import type {TypeConstraint} from '../Operator.ts';
import {Validator} from '../Validator.ts';
import type {
	TYPE as AST_TYPE,
} from './index.ts';
import {AstNode} from './AstNode.ts';
import type {Key} from './Key.ts';



export class ParameterGeneric extends AstNode {
	public readonly id?: bigint;


	public constructor(
		start_node: SyntaxNodeFamily<'parameter_generic', ['optional']>,
		public readonly identifier: Serializable | null,
		public readonly named:      boolean,
		public readonly optional:   boolean,
		public readonly key:        Key | null,
		public readonly constraint: {readonly dir: TypeConstraint, readonly typenode: AST_TYPE.Type} | null,
		public readonly typenode:   AST_TYPE.Type | null,
	) {
		super(start_node, {named, optional}, [
			...(key        ? [key]                 : []),
			...(constraint ? [constraint.typenode] : []),
			...(typenode   ? [typenode]            : []),
		]);
		if (this.identifier) {
			this.id = Validator.cookTokenIdentifier(this.identifier.source);
		}
	}


	public get labelId(): bigint | undefined {
		return this.key?.id ?? this.id;
	}
}
