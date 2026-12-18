import {
	memoizeGetter,
} from '../../lib/index.ts';
import type {SyntaxNodeFamily} from '../utils-private.ts';
import type {Validator} from '../Validator.ts';
import {AstNode} from './AstNode.ts';
import type {Functionlike} from './Functionlike.ts';
import type * as EXPR from './expression/index.ts';



export class Capture extends AstNode {
	public constructor(
		start_node: SyntaxNodeFamily<'capture', ['ref']>,
		public readonly variable: EXPR.Variable,
		public readonly ref:      boolean,
	) {
		super(start_node, {ref}, [variable]);
	}

	/**
	 * A Capture’s validator is the enclosing validator of the function
	 * because the Capture needs access to the variable declared outside the function.
	 */
	@memoizeGetter
	public override get validator(): Validator {
		return (this.parent as Functionlike).enclosingValidator;
	}
}
