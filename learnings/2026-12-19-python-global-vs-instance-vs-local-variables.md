# Global vs instance vs local variables in Python

Both `print_info()` and `talk()` can read `self.b`. Only `print_info()` can read the local variable `l` it creates. The key is where you assign each value.

| Variable type | Where you assign it | Who can read it? |
| --- | --- | --- |
| Global | `a = 10` at the top level of the file | Both methods can read `a` by name. |
| Instance | `self.b = 11` inside a method such as `__init__()` | Methods on the same object can read `self.b`. Each object can have its own value. |
| Local | `l = 10` inside `print_info()` | Each call to `print_info()` gets its own `l`. |
| Class | `b = 11` directly inside `class Person` | The class and any instance without its own `b` share this value. |

## Why does `self.b` work in the original example?

[![The instance has no b of its own, so self.b finds 11 on the Person class.](images/python-class-variable.webp)](../chapter_07_PythonProgramming/ex_19_Instance_Variables/116_IV.py)

```python
a = 10  # Global variable


class Person:
    b = 11  # Class variable

    def print_info(self):
        l = 10  # Local variable (lowercase L)
        print("Global a =", a)
        print("Local l =", l)
        print("self.b =", self.b)

    def talk(self):
        print("self.b =", self.b)


person = Person()
person.print_info()
person.talk()
```

**Output**

```text
Global a = 10
Local l = 10
self.b = 11
self.b = 11
```

Here, `self` refers to `person`. When Python reads `self.b`, it checks whether `person` has its own `b`. Since it doesn't, Python uses **`Person.b`**, which is `11`.

Adding `print(l)` inside `talk()` would raise a `NameError`. Calling `print_info()` first doesn't make its local variables available to `talk()`.

## Give each person their own `b`

Move the assignment into `__init__()` and write `self.b = 11`. Python runs `__init__()` each time you create a `Person`.

```python
class Person:
    def __init__(self):
        self.b = 11  # Instance variable

    def talk(self):
        print(self.b)


alice = Person()
bob = Person()
alice.b = 20

alice.talk()
bob.talk()
```

**Output**

```text
20
11
```

When `alice.talk()` runs, `self` is `alice`. When `bob.talk()` runs, `self` is `bob`. Changing `alice.b` leaves `bob.b` at `11`.
