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
}



export function is_Functionlike(node: AstNode): node is Functionlike {
	return node instanceof EXPR.Function || node instanceof STMT.DeclarationFunction;
}
