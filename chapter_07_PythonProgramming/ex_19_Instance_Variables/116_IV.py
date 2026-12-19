a = 10 # Global variable

class Person:
    b = 11  # Class variable, shared until an instance sets its own b

    def print_info(self):
        l = 10 # Local variable
        print(self.b)
        print(a)
        print(l)

    def talk(self):
        print(self.b)
        # print(l)
