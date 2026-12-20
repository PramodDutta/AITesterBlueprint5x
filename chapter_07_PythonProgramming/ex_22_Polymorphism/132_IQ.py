class TestSuite:
    def info(self):
        print("Test suite information")

class BaseTest(TestSuite):
    def setup(self):
        print("Base setup")

    def run(self):
        print("Base test execution")

class LoginTest(BaseTest):
    pass

class APITest(BaseTest):
    pass
    # def run(self):  # overriding
    #     print("API test execution")

t = LoginTest()
t.run()