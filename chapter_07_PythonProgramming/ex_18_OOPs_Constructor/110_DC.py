class MobilePhone:
    model : None

# Default Constructor
    def __init__(self):
        print("I will be called, when Obj is created!")


    def talk(self):
        print("Talk")

iphone = MobilePhone()
iphone.talk()