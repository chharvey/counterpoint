import * as assert from 'node:assert';
import type {SyntaxNode} from 'tree-sitter';
import {
	assert_instanceof,
	memoizeGetter,
} from '../../../lib/index.ts';
import {
	type CplConfig,
	CONFIG_DEFAULT,
} from '../../../core/index.ts';
import {VALUE} from '../../../typer/index.ts';
import {Keyword} from '../../../parser/index.ts';
import {
	type SyntaxNodeType,
	isSyntaxNodeType,
} from '../../utils-private.ts';
import {Validator} from '../../Validator.ts';
import {valueOfTokenNumber} from '../utils-private.ts';
import {Expression} from './Expression.ts';



export class Constant extends Expression {
	public static override fromSource(src: string, config: CplConfig = CONFIG_DEFAULT): Constant {
		const expression: Expression = Expression.fromSource(src, config);
		assert_instanceof(expression, Constant);
		return expression;
	}

	private static keywordValue(source: string): VALUE.Null | VALUE.Boolean {
		return new Map<string, VALUE.Null | VALUE.Boolean>([
			[Keyword.NULL,  VALUE.NULL],
			[Keyword.FALSE, VALUE.FALSE],
			[Keyword.TRUE,  VALUE.TRUE],
		]).get(source) ?? assert.fail(`Constant.keywordValue did not expect the keyword \`${source}\`.`);
	}


	public constructor(
		/** The node in the parse tree to which this Constant corresponds. */
		private readonly startNode: (
			| SyntaxNodeType<'template_full'>
			| SyntaxNodeType<'template_head'>
			| SyntaxNodeType<'template_middle'>
			| SyntaxNodeType<'template_tail'>
			| SyntaxNodeType<'primitive_literal'>
		),
	) {
		super(startNode);
	}

	@memoizeGetter
	public get interpreterValue(): VALUE.Primitive {
		if (isSyntaxNodeType(this.startNode, /^template_(full|head|middle|tail)$/)) {
			return new VALUE.String(Validator.cookTokenTemplate(this.startNode.text));
		}
		assert.ok(isSyntaxNodeType(this.startNode, 'primitive_literal'), `Expected ${this.startNode} to be a primitive.`);
		const node: SyntaxNode = this.startNode.namedChild(0)!;
		switch (true) {
			case isSyntaxNodeType(node, /^(integer|natural|float)$/): {
				return valueOfTokenNumber(node.text);
			}
			case isSyntaxNodeType(node, 'string'): {
				return new VALUE.String(Validator.cookTokenString(node.text));
			}
			case isSyntaxNodeType(node, 'keyword_value'): {
				return Constant.keywordValue(node.children[0].text);
			}
			default: {
				assert.strictEqual(this.startNode.children.length, 2, `Expected ${this.startNode} to be a symbol.`);
				assert.ok(isSyntaxNodeType(node, 'word'));
				return new VALUE.Symbol(Validator.wordNodeId(node), node.text);
			}
		}
	}
}
