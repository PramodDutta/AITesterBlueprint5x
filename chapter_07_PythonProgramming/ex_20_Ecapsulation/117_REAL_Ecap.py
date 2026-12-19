class Home:
    def __init__(self):
        self.public_iv = "father"
        self._protected_iv = "brother"
        self.__private_iv = "son"

    def mom(self):
        print(self.__private_iv)

    def __wife(self):
        print(self.__private_iv)

    def _big_brothe(self):
            print(self.__private_iv)

object_ref = Home()
print(object_ref.public_iv)
# print(object_ref.__private_iv)
# print(object_ref._protected_iv)