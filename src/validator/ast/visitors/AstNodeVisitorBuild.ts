import * as assert from 'node:assert';
import * as xjs from 'extrajs';
import {
	type Temp,
	BuilderSymbolStatus,
	type Builder,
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
import type {ParameterGeneric} from '../ParameterGeneric.ts';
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


	public constructor() {
		super();
		this.#exprVisitorBuild = new ExprVisitorBuild();
	}


	@runOncePerNode
	public override visitParameterGeneric(node: ParameterGeneric): void {
		return this.defaultVisit(node);
	}

	@runOncePerNode
	public override visitParameterFunction(node: ParameterFunction): void {
		if (node.identifier) {
			const symbol = (node.parent as Functionlike).block.validator.getSymbol(node.id!) as SymbolSchemaVar;
			symbol.irType = symbol.isUninitialized ? new TYPE.Maybe(symbol.type) : symbol.type;
			node.builder.params.push(symbol);

			if (node.optional) {
				const param_index: bigint = BigInt(node.builder.params.length - 1);

				const label_then:  string = node.builder.newLabel();
				const label_else:  string = node.builder.newLabel();
				const label_endif: string = symbol.isUninitialized ? node.builder.newLabel() : label_else;

				// if param value was not supplied by caller, use default value (if present), else `None`;
				// else if param is uninitialized, use `Some` of supplied value;
				// else, do nothing
				node.builder.terminateBlock(new OP.GotoConditional(
					new OP.Get(OP.VarScope.PARAM, symbol, param_index, true),
					label_then,
					symbol.isUninitialized ? label_else : label_endif,
				));

				node.builder.initiateBlock(label_then);
				node.builder.pushInstruction(new OP.Set(
					OP.VarScope.PARAM,
					symbol,
					symbol.isUninitialized
						? new OP.MaybeNew(symbol.type)
						: this.#exprVisitorBuild.visit(node.expr!).asTac(node.builder),
					param_index,
				));
				node.builder.terminateBlock(new OP.Goto(label_endif));

				if (symbol.isUninitialized) {
					node.builder.initiateBlock(label_else);
					node.builder.pushInstruction(new OP.Set(
						OP.VarScope.PARAM,
						symbol,
						new OP.MaybeNew(symbol.type, new OP.Get(OP.VarScope.PARAM, symbol, param_index)),
						param_index,
					));
					node.builder.terminateBlock(new OP.Goto(label_endif));
				}

				node.builder.initiateBlock(label_endif);
			}

			return node.builder.setSymbolStatus(symbol, BuilderSymbolStatus.SET);
		}
	}

	@runOncePerNode
	public override visitCapture(node: Capture): void {
		const symbol = (node.parent as Functionlike).block.validator.getSymbol(node.variable.id) as SymbolSchemaVar;
		symbol.irType = symbol.isUninitialized ? new TYPE.Maybe(symbol.type) : symbol.type;
		if (!node.ref) {
			node.builder.captures.push([symbol, this.#exprVisitorBuild.visit(node.variable).asTac(node.builder)]);
		}
		return node.builder.setSymbolStatus(symbol, BuilderSymbolStatus.SET);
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
		)).forEach((schema) => node.builder.setSymbolStatus(schema, BuilderSymbolStatus.SET));

		node.block && this.visit(node.block);
		node.builder.endProgram();
		return node.builder.validate();
	}

	@runOncePerNode
	public override visitDeclVariable(stmt: STMT.DeclarationVariable): void {
		const symbol: SymbolSchemaVar | undefined = stmt.assignee ? stmt.validator.getSymbol(stmt.id!) as SymbolSchemaVar : undefined;
		const value:  OP.Value                    = stmt.assigned ? this.#exprVisitorBuild.visit(stmt.assigned) : new OP.MaybeNew(symbol!.type);
		if (stmt.assignee) {
			symbol!.irType = value.type;
			if (symbol!.inEnv) {
				stmt.builder.pushInstruction(new OP.Decl(OP.VarScope.GLOBAL, symbol!));
				return stmt.builder.pushInstruction(new OP.Set(OP.VarScope.GLOBAL, symbol!, value));
			} else {
				stmt.builder.declareLocal(symbol!);
				return stmt.builder.pushInstruction(new OP.Set(OP.VarScope.LOCAL, symbol!, value));
			}
		} else {
			return stmt.builder.pushInstruction(new OP.Drop(value));
		}
	}

	@runOncePerNode
	public override visitDeclFunction(stmt: STMT.DeclarationFunction): void {
		if (stmt.identifier) {
			new AstNodeVisitorBuild().visitFunctionlike(stmt);
			return stmt.parent!.builder.pushInstruction(this.#hoistFuncDecl(stmt));
		}
	}

	@runOncePerNode
	public override visitStmtExpr(stmt: STMT.StatementExpression): void {
		if (stmt.expr) {
			return stmt.builder.pushInstruction(new OP.Drop(this.#exprVisitorBuild.visit(stmt.expr)));
		}
	}

	@runOncePerNode
	public override visitStmtClaim(stmt: STMT.StatementClaim): void {
		return stmt.builder.pushInstruction(new OP.Drop(this.#exprVisitorBuild.visit(stmt.assignee)));
	}

	@runOncePerNode
	public override visitStmtReassignment(stmt: STMT.StatementReassignment): void {
		if (stmt.assignee instanceof EXPR.Variable) {
			const symbol = stmt.validator.getSymbol(stmt.assignee.id) as SymbolSchemaVar;
			let value: OP.Value;
			if (stmt.assigned) {
				value = this.#exprVisitorBuild.visit(stmt.assigned);
				if (symbol.isUninitialized) {
					value = new OP.MaybeNew(symbol.type, value.asTac(stmt.builder));
				}
			} else {
				value = new OP.MaybeNew(symbol.type);
			}
			symbol.irType = value.type;

			const local_idx: number | undefined = stmt.builder.locals  .entries().toArray().toReversed().find(([_, schema])   => schema === symbol)?.[0];
			const param_idx: number | undefined = stmt.builder.params  .entries().toArray().toReversed().find(([_, schema])   => schema === symbol)?.[0];
			const capt_idx:  number | undefined = stmt.builder.captures.entries().toArray().toReversed().find(([_, [schema]]) => schema === symbol)?.[0];

			const op_set: OP.Set = (
				local_idx !== undefined ? new OP.Set(OP.VarScope.LOCAL, symbol, value) :
				param_idx !== undefined ? new OP.Set(OP.VarScope.PARAM, symbol, value, BigInt(param_idx)) :
				capt_idx  !== undefined ? assert.fail('Copy-captures are not writable.') :
				new OP.Set(OP.VarScope.GLOBAL, symbol, value)
			);
			return stmt.builder.pushInstruction(op_set);
		} else if (stmt.assigned) {
			assert_instanceof(stmt.assignee.accessor, EXPR.Expression);
			const base_value:    OP.ValueTac = this.#exprVisitorBuild.visit(stmt.assignee.base).asTac(stmt.builder);
			const base_typename: OP.TypeName = OP.ast_type_name(base_value.type);
			assert.ok([OP.TypeName.LIST, OP.TypeName.DICT, OP.TypeName.SET, OP.TypeName.MAP].includes(base_typename), `Expected ${OP.TypeName[base_typename]} to be a dynamic collection.`);
			return stmt.builder.pushInstruction(new OP.CollectionDynamicSet(
				base_typename as OP.CollectionDynamicName,
				base_value,
				this.#exprVisitorBuild.visit(stmt.assignee.accessor) .asTac(stmt.builder),
				this.#exprVisitorBuild.visit(stmt.assigned)          .asTac(stmt.builder),
			));
		}
		return assert.fail('Expected `TypeCheck(SemanticStatementReassignment)` to throw by now.');
	}

	@runOncePerNode
	public override visitStmtConditional(stmt: STMT.StatementConditional): void {
		let condition: () => OP.Value = () => this.#exprVisitorBuild.visit(stmt.condition);
		if (stmt.unless) {
			condition = () => new OP.Unop(OP.OpCode.NOT, this.#exprVisitorBuild.visit(stmt.condition).asTac(stmt.builder), TYPE.BOOL);
		}

		const label_then:  string = stmt.builder.newLabel();
		const label_else:  string = stmt.builder.newLabel();
		const label_endif: string = stmt.alternative ? stmt.builder.newLabel() : label_else;

		stmt.builder.terminateBlock(new OP.GotoConditional(condition(), label_then, stmt.alternative ? label_else : label_endif));

		stmt.builder.initiateBlock(label_then);
		this.visit(stmt.consequent);
		stmt.builder.terminateBlock(new OP.Goto(label_endif));

		if (stmt.alternative) {
			stmt.builder.initiateBlock(label_else);
			this.visit(stmt.alternative);
			stmt.builder.terminateBlock(new OP.Goto(label_endif));
		}

		return stmt.builder.initiateBlock(label_endif);
	}

	@runOncePerNode
	public override visitStmtLoop(stmt: STMT.StatementLoop): void {
		let condition: () => OP.Value = () => this.#exprVisitorBuild.visit(stmt.condition);
		if (stmt.until) {
			condition = () => new OP.Unop(OP.OpCode.NOT, this.#exprVisitorBuild.visit(stmt.condition).asTac(stmt.builder), TYPE.BOOL);
		}

		stmt.labelWhile    = stmt.builder.newLabel();
		stmt.labelDo       = stmt.doFirst ? stmt.labels.while! : stmt.builder.newLabel();
		stmt.labelEndwhile = stmt.builder.newLabel();

		if (stmt.doFirst) {
			stmt.builder.terminateBlock(new OP.Goto(stmt.labels.do!));

			stmt.builder.initiateBlock(stmt.labels.do!);
			this.visit(stmt.block);
			stmt.builder.terminateBlock(new OP.GotoConditional(condition(), stmt.labels.do!, stmt.labels.endwhile!));
		} else {
			stmt.builder.terminateBlock(new OP.Goto(stmt.labels.while!));

			stmt.builder.initiateBlock(stmt.labels.while!);
			stmt.builder.terminateBlock(new OP.GotoConditional(condition(), stmt.labels.do!, stmt.labels.endwhile!));

			stmt.builder.initiateBlock(stmt.labels.do!);
			this.visit(stmt.block);
			stmt.builder.terminateBlock(new OP.Goto(stmt.labels.while!));
		}

		return stmt.builder.initiateBlock(stmt.labels.endwhile!);
	}

	@runOncePerNode
	public override visitStmtIteration(stmt: STMT.StatementIteration): void {
		const iterable: OP.ValueTac = this.#exprVisitorBuild.visit(stmt.iterable).asTac(stmt.builder);
		const index:    Temp        = stmt.builder.newTemp(TYPE.NAT);
		const get_index             = new OP.Get(OP.VarScope.LOCAL, index);
		assert_instanceof(iterable.type, TYPE.List);

		stmt.labelWhile    = stmt.builder.newLabel();
		stmt.labelDo       = stmt.builder.newLabel();
		stmt.labelEndwhile = stmt.builder.newLabel();

		stmt.builder.declareLocal(index);
		stmt.builder.pushInstruction(new OP.Set(OP.VarScope.LOCAL, index, new OP.Const(VALUE.NAT_0)));
		stmt.builder.terminateBlock(new OP.Goto(stmt.labels.while!));

		stmt.builder.initiateBlock(stmt.labels.while!);
		stmt.builder.terminateBlock(new OP.GotoConditional(new OP.Binop(
			OP.OpCode.LT,
			get_index,
			new OP.Unop(OP.OpCode.LIST_COUNT, iterable, TYPE.NAT).asTac(stmt.builder),
			TYPE.BOOL,
		), stmt.labels.do!, stmt.labels.endwhile!));

		stmt.builder.initiateBlock(stmt.labels.do!);
		if (stmt.assignee) {
			const symbol = stmt.block.validator.getSymbol(stmt.id!) as SymbolSchemaVar;
			symbol.irType = iterable.type.typearg;
			stmt.builder.declareLocal(symbol);
			stmt.builder.pushInstruction(new OP.Set(OP.VarScope.LOCAL, symbol, new OP.CollectionDynamicGet(
				OP.TypeName.LIST,
				iterable,
				get_index,
				iterable.type.typearg,
			)));
		}
		this.visit(stmt.block);
		stmt.builder.pushInstruction(new OP.Set(OP.VarScope.LOCAL, index, new OP.Binop(OP.OpCode.NAT_ADD, get_index, new OP.Const(VALUE.NAT_1), index.type)));
		stmt.builder.terminateBlock(new OP.Goto(stmt.labels.while!));

		return stmt.builder.initiateBlock(stmt.labels.endwhile!);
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
		stmt.builder.terminateBlock(new OP.Goto(stmt.skip ? labels.while : labels.endwhile));
		return stmt.builder.initiateBlock(stmt.builder.newLabel(true));
	}

	@runOncePerNode
	public override visitStmtReturn(stmt: STMT.StatementReturn): void {
		return stmt.builder.pushInstruction(new OP.Return(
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
		fn.builder.endProgram();
		return fn.builder.validate();
	}

	@memoizePerNode
	#hoistFuncDecl(decl: STMT.DeclarationFunction): OP.Set {
		const symbol                        = decl.validator.getSymbol(decl.id!) as SymbolSchemaFunc;
		const ovl_type:       TYPE.Function = symbol.types.get(decl)!;
		const parent_builder: Builder       = decl.parent!.builder;
		const temp:           Temp          = parent_builder.newTemp(ovl_type);

		parent_builder.setFunc(symbol.id, ovl_type, temp);
		parent_builder.pushInstruction(new OP.Decl(OP.VarScope.GLOBAL, temp));
		parent_builder.setSymbolStatus(temp, BuilderSymbolStatus.SET);

		return new OP.Set(OP.VarScope.GLOBAL, temp, new OP.FuncNew(
			ovl_type,
			symbol.source,
			decl.source.replaceAll(/\s+/g, ' '),
			decl.builder,
		));
	}
}
