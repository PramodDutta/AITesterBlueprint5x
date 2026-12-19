class Dog:
    name = None
    breed = None
    height = None
    weight = None
    race = None
# PC - param constructor
    def __init__(self, nameGiven, breedGiven):
        print("PC")
        self.name = nameGiven
        self.breed = breedGiven

    def bark(self):
        print("Barking! -> ",self.name)

    def talk(self):
        print("talking")



chow = Dog("chow","mastiff")
chow.bark()

desi = Dog("rancho","desi")
desi.bark()