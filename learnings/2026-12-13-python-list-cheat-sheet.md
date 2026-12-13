# Python list cheat sheet

A list keeps items in order, allows duplicates, and lets you change items. Indexes start at `0`.

## All 11 list methods

Each row starts with a fresh `numbers = [10, 20, 30, 20, 40]`. Methods that change the list in place return `None`, except for **`pop()`**, which returns the item it removes.

| Method call | What it does | Returns | `numbers` afterward |
| --- | --- | --- | --- |
| `numbers.append([50, 60])` | Adds the whole list as **one item** | `None` | `[10, 20, 30, 20, 40, [50, 60]]` |
| `numbers.extend([50, 60])` | Adds **each item** from an iterable | `None` | `[10, 20, 30, 20, 40, 50, 60]` |
| `numbers.insert(1, 15)` | Inserts `15` before index `1` | `None` | `[10, 15, 20, 30, 20, 40]` |
| `numbers.remove(20)` | Removes the first matching **value** | `None` | `[10, 30, 20, 40]` |
| `numbers.pop(2)` | Removes and returns the item at **index** `2` | `30` | `[10, 20, 20, 40]` |
| `numbers.clear()` | Removes all items | `None` | `[]` |
| `numbers.index(20)` | Finds the first matching index | `1` | Unchanged |
| `numbers.count(20)` | Counts matching items | `2` | Unchanged |
| `numbers.sort()` | Sorts in ascending order | `None` | `[10, 20, 20, 30, 40]` |
| `numbers.reverse()` | Flips the current order | `None` | `[40, 20, 30, 20, 10]` |
| `numbers.copy()` | Makes a shallow copy | `[10, 20, 30, 20, 40]` | Unchanged |

- **Removing items.** `numbers.pop()` takes the last item. `pop()` raises `IndexError` if the list is empty or the index is out of range.
- **Finding duplicates.** `numbers.index(20, 2, 4)` searches from index `2` up to but excluding `4`. It returns `3`. Both `index()` and `remove()` raise `ValueError` if they find no match.
- **Sorting.** Use `numbers.sort(reverse=True)` for descending order. Use `names.sort(key=len)` to order strings by length. Writing `numbers = numbers.sort()` replaces `numbers` with `None`. Use `ordered = sorted(numbers)` to keep the original order.
- **Copying.** `other = numbers` gives the same list a second name. `other = numbers.copy()` makes a new outer list. Any nested lists are still shared.

## Built-in functions you can use with lists

Call a built-in as `len(numbers)` and a method as `numbers.count(20)`. The examples below use the same starting list.

| Task | Example | Result |
| --- | --- | --- |
| Create an empty list | `list()` | `[]` |
| Convert an iterable to a list | `list(range(1, 4))` | `[1, 2, 3]` |
| Count all items | `len(numbers)` | `5` |
| Find the smallest value | `min(numbers)` | `10` |
| Find the largest value | `max(numbers)` | `40` |
| Add the values | `sum(numbers)` | `120` |
| Make a sorted list | `sorted(numbers, reverse=True)` | `[40, 30, 20, 20, 10]` |
| Read items backward | `list(reversed(numbers))` | `[40, 20, 30, 20, 10]` |
| Check if any item passes a test | `any(n > 30 for n in numbers)` | `True` |
| Check if every item passes a test | `all(n > 10 for n in numbers)` | `False` |
| Pair indexes with values | `list(enumerate(numbers[:2]))` | `[(0, 10), (1, 20)]` |
| Pair two lists by position | `list(zip(["A", "B"], [10, 20]))` | `[('A', 10), ('B', 20)]` |
| Transform each item | `list(map(str, numbers))` | `['10', '20', '30', '20', '40']` |
| Keep matching items | `list(filter(lambda n: n > 20, numbers))` | `[30, 40]` |

The outer `list()` collects the items produced by `reversed()`, `enumerate()`, `zip()`, `map()`, and `filter()` so you can see all the results at once.

## Indexing, slicing, and other list operations

| Task | Example | Result or effect |
| --- | --- | --- |
| Read the first or last item | `numbers[0]`, `numbers[-1]` | `10`, `40` |
| Slice from index 1 up to 4, excluding 4 | `numbers[1:4]` | `[20, 30, 20]` |
| Take every second item | `numbers[::2]` | `[10, 30, 40]` |
| Make a reversed copy | `numbers[::-1]` | `[40, 20, 30, 20, 10]` |
| Check membership | `20 in numbers`, `50 not in numbers` | `True`, `True` |
| Replace one item | `numbers[0] = 5` | `[5, 20, 30, 20, 40]` |
| Delete a slice | `del numbers[1:3]` | `[10, 20, 40]` |
| Join lists | `[10, 20] + [30]` | `[10, 20, 30]` |
| Repeat items | `[10, 20] * 2` | `[10, 20, 10, 20]` |
| Build a list with a comprehension | `[n for n in numbers if n > 20]` | `[30, 40]` |

## Try it with failed tests

Build an alphabetical retry list with each failed test listed once. Keep the original list so you can count repeated failures.

```python
failures = ["login", "checkout", "login", "search"]
retry = sorted(set(failures))  # set removes duplicates, sorted returns a new list

print(retry)
print(failures.count("login"))
print(failures)
```

**Output**

```text
['checkout', 'login', 'search']
2
['login', 'checkout', 'login', 'search']
```
