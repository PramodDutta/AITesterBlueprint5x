# Python `pass` vs `continue`

| Statement | What happens when Python reaches it? | When to use it |
| --- | --- | --- |
| `pass` | Python does nothing and moves to the next statement. | A block needs a statement, but you want to leave it empty for now. |
| `continue` | Python skips the rest of the current loop iteration. A `for` loop requests the next item, and a `while` loop checks its condition again. | You want to skip processing one item and keep looping. |

## Try both on the same input

![When the condition matches 2, the pass example prints 1, 2, 3. The continue example prints 1 and 3.](images/python-pass-vs-continue.webp)

```python
for number in [1, 2, 3]:
    if number == 2:
        pass
    print(number)
```

**Output**

```text
1
2
3
```

When `number` is `2`, Python executes `pass` and then reaches `print(number)`. Change just that one line to `continue` and watch what happens to `2`.

```python
for number in [1, 2, 3]:
    if number == 2:
        continue
    print(number)
```

**Output**

```text
1
3
```

This time, `continue` skips the call to `print` for `2`. The loop picks up `3` and prints it.

## Use `pass` as a placeholder

You can also use `pass` outside a loop. This function is valid Python while its implementation is pending.

```python
def test_login():
    pass
```

`continue` requires an enclosing `for` or `while` loop. To end the loop early, see [Using `break` in Python](2026-12-12-python-break.md).
