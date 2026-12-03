import * as assert from 'node:assert';
import * as xjs from 'extrajs';
import {
	type Temp,
	type BuilderSymbol,
	BuilderSymbolStatus,
	Builder,
	OP,
} from '../../../index.ts';
import {assert_instanceof} from '../../../lib/index.ts';
import {
	VALUE,
	TYPE,
} from '../../../typer/index.ts';
import {
	type CoreLibName,
	CORE_LIB_NAMES,
} from '../../../parser/index.ts';
import {
	type SymbolSchemaVar,
	type SymbolSchemaFunc,
	SymbolSchemaClass,
} from '../../index.ts';
import {
	AstNodeVisitor,
	type AstNode,
} from '../AstNode.ts';
import type {Functionlike} from '../Functionlike.ts';
import type {ParameterFunction} from '../ParameterFunction.ts';
import type {Capture} from '../Capture.ts';
import type {Block} from '../Block.ts';
import type {Goal} from '../Goal.ts';
import * as EXPR from '../expression/index.ts';
import * as STMT from '../statement/index.ts';
import {StatementBreakable} from '../statement/StatementBreakable.ts';
import {
	memoizePerNode,
	runOncePerNode,
} from './decorators.ts';
import {ExprVisitorBuild} from './ExprVisitorBuild.ts';



export class AstNodeVisitorBuild extends AstNodeVisitor<void> {
	readonly #exprVisitorBuild: ExprVisitorBuild;


	public constructor(private readonly builder: Builder) {
		super();
		this.#exprVisitorBuild = new ExprVisitorBuild(this.builder);
	}


	@runOncePerNode
	public override visitParameterFunction(node: ParameterFunction): void {
		if (node.identifier) {
			const symbol = (node.parent as Functionlike).block.validator.getSymbol(node.id!) as SymbolSchemaVar;
			symbol.irType = symbol.isUninitialized ? new TYPE.Maybe(symbol.type) : symbol.type;
			this.builder.params.push(symbol);
			return this.builder.setSymbolStatus(symbol, BuilderSymbolStatus.SET);
		}
	}

	@runOncePerNode
	public override visitCapture(node: Capture): void {
		const symbol = (node.parent as Functionlike).block.validator.getSymbol(node.variable.id) as SymbolSchemaVar;
		symbol.irType = symbol.isUninitialized ? new TYPE.Maybe(symbol.type) : symbol.type;
		this.builder.captures.push(symbol);
		// TODO: separate copy-captures from ref-captures
		return this.builder.setSymbolStatus(symbol, BuilderSymbolStatus.SET);
	}

	@runOncePerNode
	public override visitBlock(node: Block): void {
		xjs.Array.forEachAggregated(node.children.filter((stmt) => stmt instanceof STMT.DeclarationFunction), (fn) => {
			if (fn.identifier) {
				this.#hoistFuncDecl(fn);
			}
		});
		return xjs.Array.forEachAggregated(node.children, (stmt) => this.visit(stmt));
	}

	@runOncePerNode
	public override visitGoal(node: Goal): void {
		node.validator.getAllSymbols().values().filter((schema): schema is SymbolSchemaClass => (
			schema instanceof SymbolSchemaClass &&
			CORE_LIB_NAMES.includes(schema.source as CoreLibName)
		)).forEach((schema) => this.builder.setSymbolStatus(schema, BuilderSymbolStatus.SET));

		node.block && this.visit(node.block);
		this.builder.terminateBlock(new OP.EndProgram());
		return this.builder.validate();
	}

	@runOncePerNode
	public override visitDeclVariable(stmt: STMT.DeclarationVariable): void {
		const symbol: SymbolSchemaVar | undefined = stmt.assignee ? stmt.validator.getSymbol(stmt.id!) as SymbolSchemaVar : undefined;
		const value:  OP.Value                    = stmt.assigned ? this.#exprVisitorBuild.visit(stmt.assigned) : new OP.MaybeNew(symbol!.type);
		if (stmt.assignee) {
			symbol!.irType = value.type;
			this.builder.declareLocal(symbol!);
			return this.builder.pushInstruction(new OP.Set(OP.VarScope.LOCAL, symbol!, value));
		} else {
			return this.builder.pushInstruction(new OP.Drop(value));
		}
	}

	@runOncePerNode
	public override visitDeclFunction(stmt: STMT.DeclarationFunction): void {
		if (stmt.identifier) {
			const [op_set, func_builder] = this.#hoistFuncDecl(stmt);
			stmt.captures.forEach((capt) => func_builder.upvalues.push(this.#exprVisitorBuild.visit(capt.variable)));
			new AstNodeVisitorBuild(func_builder).visitFunctionlike(stmt);

			return this.builder.pushInstruction(op_set());
		}
	}

	@runOncePerNode
	public override visitStmtExpr(stmt: STMT.StatementExpression): void {
		if (stmt.expr) {
			return this.builder.pushInstruction(new OP.Drop(this.#exprVisitorBuild.visit(stmt.expr)));
		}
	}

	@runOncePerNode
	public override visitStmtClaim(stmt: STMT.StatementClaim): void {
		return this.builder.pushInstruction(new OP.Drop(this.#exprVisitorBuild.visit(stmt.assignee)));
	}

	@runOncePerNode
	public override visitStmtReassignment(stmt: STMT.StatementReassignment): void {
		if (stmt.assignee instanceof EXPR.Variable) {
			const symbol = stmt.validator.getSymbol(stmt.assignee.id) as SymbolSchemaVar;
			let value: OP.Value;
			if (stmt.assigned) {
				value = this.#exprVisitorBuild.visit(stmt.assigned);
				if (symbol.isUninitialized) {
					value = new OP.MaybeNew(symbol.type, value.asTac(this.builder));
				}
			} else {
				value = new OP.MaybeNew(symbol.type);
			}
			symbol.irType = value.type;

			const found_local: [number, BuilderSymbol] | undefined = this.builder.locals  .entries().toArray().toReversed().find(([_, schema]) => schema === symbol);
			const found_param: [number, BuilderSymbol] | undefined = this.builder.params  .entries().toArray().toReversed().find(([_, schema]) => schema === symbol);
			const found_capt:  [number, BuilderSymbol] | undefined = this.builder.captures.entries().toArray().toReversed().find(([_, schema]) => schema === symbol);

			const op_set: OP.Set = (
				found_local !== undefined ? new OP.Set(OP.VarScope.LOCAL, symbol, value) :
				found_param !== undefined ? new OP.Set(OP.VarScope.PARAM, symbol, value, BigInt(found_param[0])) :
				found_capt  !== undefined ? new OP.Set(OP.VarScope.CAPT,  symbol, value, BigInt(found_capt[0])) :
				new OP.Set(OP.VarScope.GLOBAL, symbol, value)
			);
			return this.builder.pushInstruction(op_set);
		} else if (stmt.assigned) {
			assert_instanceof(stmt.assignee.accessor, EXPR.Expression);
			const base_value:    OP.ValueTac = this.#exprVisitorBuild.visit(stmt.assignee.base).asTac(this.builder);
			const base_typename: OP.TypeName = OP.ast_type_name(base_value.type);
			assert.ok([OP.TypeName.LIST, OP.TypeName.DICT, OP.TypeName.SET, OP.TypeName.MAP].includes(base_typename), `Expected ${OP.TypeName[base_typename]} to be a dynamic collection.`);
			return this.builder.pushInstruction(new OP.CollectionDynamicSet(
				base_typename as OP.CollectionDynamicName,
				base_value,
				this.#exprVisitorBuild.visit(stmt.assignee.accessor) .asTac(this.builder),
				this.#exprVisitorBuild.visit(stmt.assigned)          .asTac(this.builder),
			));
		}
		return assert.fail('Expected `TypeCheck(SemanticStatementReassignment)` to throw by now.');
	}

	@runOncePerNode
	public override visitStmtConditional(stmt: STMT.StatementConditional): void {
		let condition: () => OP.Value = () => this.#exprVisitorBuild.visit(stmt.condition);
		if (stmt.unless) {
			condition = () => new OP.Unop(OP.OpCode.NOT, this.#exprVisitorBuild.visit(stmt.condition).asTac(this.builder), TYPE.BOOL);
		}

		const label_then:  string = this.builder.newLabel();
		const label_else:  string = this.builder.newLabel();
		const label_endif: string = stmt.alternative ? this.builder.newLabel() : label_else;

		this.builder.terminateBlock(new OP.GotoConditional(condition(), label_then, stmt.alternative ? label_else : label_endif));

		this.builder.initiateBlock(label_then);
		this.visit(stmt.consequent);
		this.builder.terminateBlock(new OP.Goto(label_endif));

		if (stmt.alternative) {
			this.builder.initiateBlock(label_else);
			this.visit(stmt.alternative);
			this.builder.terminateBlock(new OP.Goto(label_endif));
		}

		return this.builder.initiateBlock(label_endif);
	}

	@runOncePerNode
	public override visitStmtLoop(stmt: STMT.StatementLoop): void {
		let condition: () => OP.Value = () => this.#exprVisitorBuild.visit(stmt.condition);
		if (stmt.until) {
			condition = () => new OP.Unop(OP.OpCode.NOT, this.#exprVisitorBuild.visit(stmt.condition).asTac(this.builder), TYPE.BOOL);
		}

		stmt.labelWhile    = this.builder.newLabel();
		stmt.labelDo       = stmt.doFirst ? stmt.labels.while! : this.builder.newLabel();
		stmt.labelEndwhile = this.builder.newLabel();

		if (stmt.doFirst) {
			this.builder.terminateBlock(new OP.Goto(stmt.labels.do!));

			this.builder.initiateBlock(stmt.labels.do!);
			this.visit(stmt.block);
			this.builder.terminateBlock(new OP.GotoConditional(condition(), stmt.labels.do!, stmt.labels.endwhile!));
		} else {
			this.builder.terminateBlock(new OP.Goto(stmt.labels.while!));

			this.builder.initiateBlock(stmt.labels.while!);
			this.builder.terminateBlock(new OP.GotoConditional(condition(), stmt.labels.do!, stmt.labels.endwhile!));

			this.builder.initiateBlock(stmt.labels.do!);
			this.visit(stmt.block);
			this.builder.terminateBlock(new OP.Goto(stmt.labels.while!));
		}

		return this.builder.initiateBlock(stmt.labels.endwhile!);
	}

	@runOncePerNode
	public override visitStmtIteration(stmt: STMT.StatementIteration): void {
		const iterable: OP.ValueTac = this.#exprVisitorBuild.visit(stmt.iterable).asTac(this.builder);
		const index:    Temp        = this.builder.newTemp(TYPE.NAT);
		const get_index             = new OP.Get(OP.VarScope.LOCAL, index);
		assert_instanceof(iterable.type, TYPE.List);

		stmt.labelWhile    = this.builder.newLabel();
		stmt.labelDo       = this.builder.newLabel();
		stmt.labelEndwhile = this.builder.newLabel();

		this.builder.declareLocal(index);
		this.builder.pushInstruction(new OP.Set(OP.VarScope.LOCAL, index, new OP.Const(VALUE.NAT_0)));
		this.builder.terminateBlock(new OP.Goto(stmt.labels.while!));

		this.builder.initiateBlock(stmt.labels.while!);
		this.builder.terminateBlock(new OP.GotoConditional(new OP.Binop(
			OP.OpCode.LT,
			get_index,
			new OP.Unop(OP.OpCode.LIST_COUNT, iterable, TYPE.NAT).asTac(this.builder),
			TYPE.BOOL,
		), stmt.labels.do!, stmt.labels.endwhile!));

		this.builder.initiateBlock(stmt.labels.do!);
		if (stmt.assignee) {
			const symbol = stmt.block.validator.getSymbol(stmt.id!) as SymbolSchemaVar;
			symbol.irType = iterable.type.typearg;
			this.builder.declareLocal(symbol);
			this.builder.pushInstruction(new OP.Set(OP.VarScope.LOCAL, symbol, new OP.CollectionDynamicGet(
				OP.TypeName.LIST,
				iterable,
				get_index,
				iterable.type.typearg,
			)));
		}
		this.visit(stmt.block);
		this.builder.pushInstruction(new OP.Set(OP.VarScope.LOCAL, index, new OP.Binop(OP.OpCode.NAT_ADD, get_index, new OP.Const(VALUE.NAT_1), index.type)));
		this.builder.terminateBlock(new OP.Goto(stmt.labels.while!));

		return this.builder.initiateBlock(stmt.labels.endwhile!);
	}

	@runOncePerNode
	public override visitStmtBreak(stmt: STMT.StatementBreak): void {
		let labels: StatementBreakable['labels'] | undefined = undefined;
		let node:   AstNode | undefined                      = stmt.parent;
		while (node && labels === undefined) {
			if (node instanceof StatementBreakable) {
				labels = node.labels;
			}
			node = node.parent;
		}
		// we should already have labels by the time we reach the root node
		assert.ok(labels, 'Expected StatementBreak to be nested inside (directly or indirectly) a StatementBreakable.');
		assert.ok(labels.while && labels.endwhile, 'Expected containing StatementBreakable to have its labels already created.');
		this.builder.terminateBlock(new OP.Goto(stmt.skip ? labels.while : labels.endwhile));
		return this.builder.initiateBlock(this.builder.newLabel(true));
	}

	@runOncePerNode
	public override visitStmtReturn(stmt: STMT.StatementReturn): void {
		return this.builder.pushInstruction(new OP.Return(
			!stmt.panic,
			stmt.expression ? this.#exprVisitorBuild.visit(stmt.expression) : undefined,
		));
	}

	public override defaultVisit(_node: AstNode): void {
		return;
	}

	public visitFunctionlike(fn: Functionlike): void {
		fn.captures   .forEach((capt)  => this.visit(capt));
		fn.parameters .forEach((param) => this.visit(param));
		this.visit(fn.block);
		this.builder.terminateBlock(new OP.EndProgram());
		return this.builder.validate();
	}

	@memoizePerNode
	#hoistFuncDecl(decl: STMT.DeclarationFunction): [() => OP.Set, Builder] {
		const symbol                  = decl.validator.getSymbol(decl.id!) as SymbolSchemaFunc;
		const ovl_type: TYPE.Function = symbol.types.get(decl)!;
		const temp:     Temp          = this.builder.newTemp(ovl_type);

		this.builder.setFunc(symbol.id, ovl_type, temp);
		this.builder.declareLocal(temp);
		this.builder.setSymbolStatus(temp, BuilderSymbolStatus.SET);

		const func_builder = new Builder(this.builder);
		// returns a thunk so that function is built after hoisting
		return [() => new OP.Set(OP.VarScope.LOCAL, temp, new OP.FuncNew(
			ovl_type,
			symbol.source,
			decl.source.replaceAll(/\s+/g, ' '),
			func_builder,
		)), func_builder];
	}
}
