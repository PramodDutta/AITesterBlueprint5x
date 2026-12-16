user_input = int(input("Enter a number"))
if user_input % 2 == 0:
    print("even")
else:
    print("odd")


# # Alternate way of doing this via the lamda
# print((lambda user_input: "print((lambda num: "Even" if num % 2 == 0 else "Odd")(int(input("Enter the number: "))))
#  " if user_input%2==0 else "odd")int(input("Enter a number")))
