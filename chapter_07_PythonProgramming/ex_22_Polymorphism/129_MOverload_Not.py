class Person:
    def say_name(self, name):
        print("1")
        print("Hi", name)

    def say_name(self, name, lastname="Dutta"):
        print("2")
        print("Hi,", name, lastname)


t = Person()
t.say_name(name="Amit",lastname="Govind")
t.say_name(name="Pramod")