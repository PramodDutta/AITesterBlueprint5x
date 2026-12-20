class ExcelReader:

    @staticmethod
    def readExcel():
        print("Reading Excel")

class MYSQLDBConnection:

    @staticmethod
    def readMySQLFile():
        print("Reading from MySQL")

class TC1:
    def run(self):
        ExcelReader.readExcel()
        MYSQLDBConnection.readMySQLFile()
        print("End of the TC1")

class TC2:

    def runTC(self):
        ExcelReader.readExcel()
        MYSQLDBConnection.readMySQLFile()
        print("Hi")

tc1 = TC1()
tc2 = TC2()
tc1.run()
tc2.runTC()
