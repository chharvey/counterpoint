/**
 * A Stack is a LIFO (last in, first out) ordered list abstract data type.
 * Items can be added to the list, but only at the end (or “top”),
 * and items can be removed from the list, but also only from the end.
 * Thus when removing items, the first item removed is the last item added.
 * The order of items stored in the list is the order they were inserted.
 * @typeparam T the type of items in this Stack
 */
export class Stack<T> {
	/** Internal implemenation of this Stack’s data. */
	readonly #array: T[] = [];


	/** Is this Stack empty? */
	public get isEmpty(): boolean {
		return this.size === 0;
	}

	/** The number of items in this Stack. */
	public get size(): number {
		return this.#array.length;
	}

	/**
	 * Provides a standard iterator.
	 * The items in this Stack are iterated over in LIFO order (from top to bottom).
	 */
	public [Symbol.iterator](): ArrayIterator<T> {
		return this.#array.toReversed()[Symbol.iterator]();
	}

	/**
	 * Provides a standard iterator, but reversed.
	 * The items in this Stack are iterated over in FIFO order (from bottom to top).
	 */
	public inspect(): ArrayIterator<T> {
		return this.#array[Symbol.iterator]();
	}

	/**
	 * Push an item to the top of this Stack.
	 * @param item the item to push
	 */
	public push(item: T): void {
		this.#array.push(item);
	}

	/**
	 * Pop an item from the top of this Stack and return it.
	 * @returns the popped item
	 * @throws  if this Stack is empty
	 */
	public pop(): T {
		if (this.isEmpty) {
			throw new RangeError('Cannot pop empty stack.');
		}
		return this.#array.pop()!;
	}

	/**
	 * Look at the top of this Stack without modifying it.
	 *
	 * If the stack is nonempty, returns the item wrapped in a 1-tuple;
	 * if empty, returns `null`.
	 * @todo    Refactor this to return a `Maybe<T>`
	 * @returns the item at the top of this Stack, or `null`
	 */
	public peek(): [T] | null {
		return this.isEmpty ? null : [this.#array.at(-1)!];
	}

	/**
	 * Get an item at an index in this Stack.
	 *
	 * The index provided is interpreted in LIFO order,
	 * that is, index 0 points to the item last inserted into this Stack,
	 * and the item first inserted has the highest index.
	 * @param   index the index to read
	 * @returns the item retrieved at the given index
	 * @throws  if the index is out of bounds
	 */
	public get(index: number): T {
		if (index < 0 || this.#array.length <= index) {
			throw new RangeError('Index out of bounds.');
		}
		return this.#array.at(-1 - index)!;
	}

	/**
	 * Get an item at an index in this Stack.
	 *
	 * The index provided is interpreted in FIFO order,
	 * that is, index 0 points to the item first inserted into this Stack,
	 * and the item last inserted has the highest index.
	 * @param   index the index to read
	 * @returns the item retrieved at the given index
	 * @throws  if the index is out of bounds
	 */
	public getFifo(index: number): T {
		if (index < 0 || this.#array.length <= index) {
			throw new RangeError('Index out of bounds.');
		}
		return this.#array.at(index)!;
	}

	/**
	 * Set an item at an index in this Stack.
	 *
	 * The index provided is interpreted in LIFO order,
	 * that is, index 0 points to the item last inserted into this Stack,
	 * and the item first inserted has the highest index.
	 * @param   index the index to write to
	 * @param   item the item to set
	 * @throws  if the index is out of bounds
	 */
	public set(index: number, item: T): void {
		if (index < 0 || this.#array.length <= index) {
			throw new RangeError('Index out of bounds.');
		}
		this.#array[this.size - 1 - index] = item;
	}

	/**
	 * Set an item at an index in this Stack.
	 *
	 * The index provided is interpreted in FIFO order,
	 * that is, index 0 points to the item first inserted into this Stack,
	 * and the item last inserted has the highest index.
	 * @param   index the index to write to
	 * @param   item the item to set
	 * @throws  if the index is out of bounds
	 */
	public setFifo(index: number, item: T): void {
		if (index < 0 || this.#array.length <= index) {
			throw new RangeError('Index out of bounds.');
		}
		this.#array[index] = item;
	}
}
