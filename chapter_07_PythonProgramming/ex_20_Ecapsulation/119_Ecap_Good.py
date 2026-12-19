class VWOLoginPage:

    def __init__(self, email_arg, password_arg):

        self.email = email_arg
        self.__password = password_arg

    def login_confirm(self):
        if self.email == "tester@example.com" and self.__password == "demo-only":
            print("Allowed to Login")
        else:
            print("Login Failed")


email = input("Enter the vwo login email ")
password = input("Enter a dummy password ")

vwo_object_ref = VWOLoginPage(email, password)
vwo_object_ref.login_confirm()
# print(vwo_object_ref.__password)  # Raises AttributeError because of name mangling.
