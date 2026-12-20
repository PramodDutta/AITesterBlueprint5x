# Class, static, instance and global variables in Python

Amit and Lucky take the same course. Where should you store the course name, each student's name and the academy name?

| Variable | Where you define it | Who shares it? | How to read it |
| --- | --- | --- | --- |
| **Class** | In the class body, e.g. `courseName = "AITB5x"` | All students share it unless a student has their own `courseName` | `AITB.courseName` |
| **Static** | Same class-body assignment, e.g. `courseName = "AITB5x"` | Same shared course name | `AITB.courseName` |
| **Instance** | On an object, e.g. `self.name = name` in `__init__()` | Each student has their own value | `s1.name` or `s2.name` |
| **Global** | At the top level of a module, e.g. `academy = "The Testing Academy"` | Functions and methods in that module can read it by name | `academy` |

**Are class and static variables different?** In Python, “static variable” is a common informal name for a **class variable**. The `@staticmethod` decorator applies to methods. It lets you call a method without Python passing an instance or class automatically.

## Two students, one course

```python
academy = "The Testing Academy"  # Global


class AITB:
    courseName = "AITB5x"  # Class (also called static)

    def __init__(self, name):
        self.name = name  # Instance


s1 = AITB("Amit")
s2 = AITB("Lucky")
print(academy)
print(s1.name, s1.courseName)
print(s2.name, s2.courseName)
```

**Output**

```text
The Testing Academy
Amit AITB5x
Lucky AITB5x
```

Here, `name` is a parameter. Assigning it to `self.name` saves the value on the student object.

## What changes when you assign through the class or the object?

Continue with the same two students. Predict what Lucky will see after each assignment.

```python
AITB.courseName = "AITB6x"
print(s1.courseName, s2.courseName)

s1.courseName = "Python Basics"
print(s1.courseName, s2.courseName)
print(AITB.courseName)
```

**Output**

```text
AITB6x AITB6x
Python Basics AITB6x
AITB6x
```

The first assignment changes the shared course for both students. The second creates an instance variable on `s1` that hides the class value for Amit. Lucky still reads `AITB.courseName`.

## When do you need the `global` keyword?

A function can read a module variable directly. Use `global` inside the function when you want to assign a new value to that module variable.

```python
enrollments = 0


def enroll():
    global enrollments
    enrollments += 1


enroll()
print(enrollments)
```

**Output**

```text
1
```
