import {Validator} from '../Validator.ts';
import type {AstNode} from './AstNode.ts';
import type {ParameterGeneric} from './ParameterGeneric.ts';
import type {ParameterFunction} from './ParameterFunction.ts';
import type {Capture} from './Capture.ts';
import type {Block} from './Block.ts';
import type * as AST_TYPE from './type/index.ts';
import * as EXPR from './expression/index.ts';
import * as STMT from './statement/index.ts';



/**
 * Known implementers:
 * - EXPR.Function
 * - STMT.DeclarationFunction
 */
export interface Functionlike extends AstNode {
	readonly paramsGen:  readonly ParameterGeneric[];
	readonly paramsFunc: readonly ParameterFunction[];
	readonly captures:   readonly Capture[];
	readonly returnType: AST_TYPE.Type | null;
	readonly block:      Block;

	/** The function’s enclosing validator (the validator of its parent node). */
	get enclosingValidator(): Validator;
}



export function is_Functionlike(node: AstNode): node is Functionlike {
	return node instanceof EXPR.Function || node instanceof STMT.DeclarationFunction;
}

export function Functionlike_isTyped(node: Functionlike): boolean {
	return node instanceof STMT.DeclarationFunction || (node as EXPR.Function).typed;
}



/**
 * Creates a new empty lexical scope for a function or function-like environment (including function types and type-functions).
 *
 * Should be memoized after creation.
 */
export function new_empty_lexical_scope(node: AST_TYPE.Function | Functionlike): Validator {
	const v = new Validator(
		// @ts-expect-error --- configs not used anymore
		{},
	);
	// add all implicitly-captured symbols to the scope
	node.parent?.validator.getAllSymbols().forEach((symb) => {
		symb.persists && v.addSymbol(symb);
	});
	return v;
}
