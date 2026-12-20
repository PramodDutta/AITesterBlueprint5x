class Father1:
    def money(self):
        print("F1 Money")

class Father2:
    def money(self):
        print("F2 Money")


class Child(Father2, Father1):
    def give_money(self):
        print("Son")
        self.money()


c = Child()
c.give_money() # MRO - method resolution order(whoever is first, gets it method resolved)
