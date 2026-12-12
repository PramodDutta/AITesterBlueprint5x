# Using `break` in Python

Use `break` to exit a `for` or `while` loop as soon as a condition is met. Execution resumes after the loop. In nested loops, `break` exits only the innermost loop that contains it.

## Stop at the first failed check

![Login passes, checkout fails, and break exits the loop before the logout check runs.](images/python-break.webp)

```python
checks = [("login", True), ("checkout", False), ("logout", True)]

for name, passed in checks:
    print(f"Checking {name}")
    if not passed:
        print(f"First failure: {name}")
        break

print("Run finished")
```

**Output**

```text
Checking login
Checking checkout
First failure: checkout
Run finished
```

The loop prints the failure before reaching `break`, so `checkout` appears in the output. It never reaches `logout`. The final `print` runs because it sits outside the loop.

## Report when a search finishes without a match

A loop can have an `else` clause. It runs when the loop finishes normally. Taking a `break` skips that clause.

```python
for status in [200, 204, 200]:
    if status >= 500:
        print(f"Found a server error: {status}")
        break
else:
    print("No server errors found")
```

**Output**

```text
No server errors found
```

Try changing `204` to `503`. The loop prints `Found a server error: 503` and exits before the `else` clause. To skip a single item and keep searching, see [Python `pass` vs `continue`](2026-12-12-python-pass-vs-continue.md).
