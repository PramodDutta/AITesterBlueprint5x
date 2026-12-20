class GrandFather:
    def oldHome(self):
        print("Hi Home ")


class Father(GrandFather):
    def bhk2(self):
        print("Hi")


class Son(Father):
    def bhk3(self):
        print("3BHK")


s = Son()
s.oldHome()
s.bhk3()
s.bhk2()
