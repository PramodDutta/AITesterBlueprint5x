class Animal:
    def __init__(self,name):
        self.name = name

    def sound(self):
        pass

class Dog(Animal):

    def sound(self):
        print(" Bark!")