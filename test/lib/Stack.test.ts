import * as assert from 'node:assert';
import * as test from 'node:test';
import {Stack} from '../../src/index.ts';



test.suite('Stack', () => {
	let stack = new Stack<number>();


	test.beforeEach(() => {
		stack = new Stack<number>();
	});


	test.suite('.constructor', () => {
		test.test('constructs a new empty stack.', () => {
			assert.ok(stack.isEmpty);
		});
	});


	test.suite('#push', () => {
		test.test('pushes to the stack.', () => {
			stack.push(42);
			return assert.strictEqual(stack.size, 1);
		});
	});


	test.suite('#pop', () => {
		test.test('pops from the stack.', () => {
			stack.push(42);
			assert.strictEqual(stack.pop(), 42);
			return assert.ok(stack.isEmpty);
		});

		test.test('pops in reverse order of push.', () => {
			stack.push(42);
			stack.push(420);
			const pop_a: number = stack.pop();
			const pop_b: number = stack.pop();
			assert.deepStrictEqual([pop_a, pop_b], [420, 42]);
			return assert.ok(stack.isEmpty);
		});

		test.test('throws when the stack is empty.', () => {
			assert.throws(() => stack.pop(), /Cannot pop empty stack/);
		});
	});


	test.suite('#peek', () => {
		test.test('looks at the end of the stack.', () => {
			stack.push(42);
			stack.push(420);
			assert.deepStrictEqual(stack.peek(), [420]);
			assert.deepStrictEqual(stack.peek(), [420]);
			assert.deepStrictEqual(stack.peek(), [420]);
			return assert.ok(!stack.isEmpty);
		});

		test.test('returns `null` when the stack is empty.', () => {
			assert.strictEqual(stack.peek(), null);
		});
	});


	test.suite('#get', () => {
		test.test('gets the item in LIFO order (index 0 is top).', () => {
			stack.push(42);
			stack.push(420);
			assert.strictEqual(stack.get(0), 420);
			return assert.strictEqual(stack.get(1), 42);
		});

		test.test('throws if argument is out of bounds.', () => {
			stack.push(42);
			stack.push(420);
			assert.throws(() => stack.get(-1), /Index out of bounds/);
			return assert.throws(() => stack.get(2), /Index out of bounds/);
		});
	});


	test.suite('#getFifo', () => {
		test.test('gets the item in FIFO order (index 0 is bottom).', () => {
			stack.push(42);
			stack.push(420);
			assert.strictEqual(stack.getFifo(0), 42);
			return assert.strictEqual(stack.getFifo(1), 420);
		});

		test.test('throws if argument is out of bounds.', () => {
			stack.push(42);
			stack.push(420);
			assert.throws(() => stack.getFifo(-1), /Index out of bounds/);
			return assert.throws(() => stack.getFifo(2), /Index out of bounds/);
		});
	});


	test.suite('#set', () => {
		test.test('sets the item in LIFO order (index 0 is top).', () => {
			stack.push(42);
			stack.push(420);
			stack.set(0, 52);
			stack.set(1, 520);
			const pop_a: number = stack.pop();
			const pop_b: number = stack.pop();
			assert.deepStrictEqual([pop_a, pop_b], [52, 520]);
		});

		test.test('throws if argument is out of bounds.', () => {
			stack.push(42);
			stack.push(420);
			assert.throws(() => stack.set(-1, 52), /Index out of bounds/);
			return assert.throws(() => stack.set(2, 520), /Index out of bounds/);
		});
	});


	test.suite('#setFifo', () => {
		test.test('sets the item in FIFO order (index 0 is bottom).', () => {
			stack.push(42);
			stack.push(420);
			stack.setFifo(0, 52);
			stack.setFifo(1, 520);
			const pop_a: number = stack.pop();
			const pop_b: number = stack.pop();
			assert.deepStrictEqual([pop_a, pop_b], [520, 52]);
		});

		test.test('throws if argument is out of bounds.', () => {
			stack.push(42);
			stack.push(420);
			assert.throws(() => stack.setFifo(-1, 52), /Index out of bounds/);
			return assert.throws(() => stack.setFifo(2, 520), /Index out of bounds/);
		});
	});


	test.suite('#[Symbol.iterator]', () => {
		test.test('iterates in LIFO order (starting from top).', () => {
			stack.push(42);
			stack.push(420);
			stack.push(4200);
			return assert.deepStrictEqual([...stack], [4200, 420, 42]);
		});
	});


	test.suite('#inspect', () => {
		test.test('iterates in FIFO order (starting from bottom).', () => {
			stack.push(42);
			stack.push(420);
			stack.push(4200);
			return assert.deepStrictEqual([...stack.inspect()], [42, 420, 4200]);
		});
	});
});
