numbers = [10, 20, 30, 20, 40]
print(numbers.index(20))
print(numbers.count(20))

numbers.sort()
print(numbers)

numbers.sort(reverse=True)
print(numbers)

# max() / min() / sum() Works for numerical lists.
print(max(numbers))  # 40
print(min(numbers))  # 10
print(sum(numbers))  # 120

print("apple" in numbers)
print(20 in numbers)

del numbers[0]
print(numbers)
