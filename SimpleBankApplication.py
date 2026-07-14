from datetime import datetime
import re
from argon2 import PasswordHasher
import argon2 
import random

class BankAccount:

    def __init__(self):

        self.__user_id = {
            "user_id": None,
            "user_name": "",
            "user_email": "",
            "creation_date": None,
            "user_balance": 0,
            "transaction_history": [],
            "transaction_time": [],
            "password": "",
            "login_username": ""
        }



    # creates a new account
    def create_account(self):

        while True:
            random_int = random.randint(1, 100000000)
            if random_int != self.__user_id["user_id"]:
                self.__user_id["user_id"] = random_int
                break

        self.__user_id["user_name"] = input("Enter your full name: ")

        # loops till a valid email is inputted
        while True:
            email = input("Enter your email: ")
            pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.com$"

            if re.fullmatch(pattern, email):
                self.__user_id["user_email"] = email
                print("Valid email accepted!")
                break
            else:
                print("Invalid email. Please try again.")

        self.__user_id["login_username"] = input("Enter your Login Username: ")

        ph = PasswordHasher()

        # loops till a valid password is inputted with at least one of each of the following: 
        # uppercase letters, lowercase letters, numbers, and special symbols 
        # it also needs to be at least 8 characters long
        while True:
            password = input("Enter your password: ")
            pattern = r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$"

            if re.fullmatch(pattern, password):
                self.__user_id["password"] = ph.hash(password)
                print("Valid password accepted!")
                break
            else:
                print("Invalid password. Please try again.")

        self.__user_id["creation_date"] = datetime.now()
        self.__user_id["user_balance"] = 0
        self.__user_id["transaction_history"] = []
        self.__user_id["transaction_time"] = []

    # Prints Account Details
    def view_account(self):

        print("\n----------------------------")
        print("User ID:", self.__user_id["user_id"])
        print("User Name:", self.__user_id["user_name"])
        print("User Email:", self.__user_id["user_email"])
        print("Date of Account Creation:", self.__user_id["creation_date"])
        print("User Balance:", self.__user_id["user_balance"])
        print("Hashed Password:", self.__user_id["password"])

        ph = PasswordHasher()

        try:
            ph.verify(self.__user_id["password"], "Panda4747*")
            print("Password verification: True")
        except argon2.exceptions.VerifyMismatchError:
            print("Password verification: False")

    # Deposit a Sum of Money
    def deposit(self):
        
        # gets user input for deposit
        deposit = int(input("\nEnter Sum to Deposit: "))

        # if deposit is not negative or zero it will go through
        if deposit > 0:
            self.__user_id["user_balance"] += deposit
            self.__user_id["transaction_history"].append(deposit)
            self.__user_id["transaction_time"].append(datetime.now())
        else:
            print("Cannot Deposit a Negative Sum, Please Try Again.")

    # Withdraw a Sum of Money
    def withdraw(self):
        
        # gets user input for withdraw
        withdraw = int(input("\nEnter Sum to Withdraw: "))

        # if withdraw is within the boundaries of the user balance it will go through
        if withdraw <= self.__user_id["user_balance"]:
            self.__user_id["user_balance"] -= withdraw
            self.__user_id["transaction_history"].append(-withdraw)
            self.__user_id["transaction_time"].append(datetime.now())
        else:
            print("Cannot Withdraw an Amount over the User Balance, Please Try Again.")

    # Transaction History
    def transaction_history(self):

        if len(self.__user_id["transaction_history"]) == 0:
            print("No transactions found.")
            return

        # walks through each transaction that has happened Deposit or Withdraw
        for i in range(len(self.__user_id["transaction_history"])):

            if self.__user_id["transaction_history"][i] > 0:
                print(f"Deposit of: ${self.__user_id['transaction_history'][i]} at {self.__user_id['transaction_time'][i]}")
            else:
                print(f"Withdraw of: ${-self.__user_id['transaction_history'][i]} at {self.__user_id['transaction_time'][i]}")


def main():

    # Initializes User as None to prevent code crashing
    User = None

    # Loops through the options until user inputs 6
    while True:

        print("\n--- Bank Menu ---")
        print("1. Create Account")
        print("2. View Account Details")
        print("3. Deposit")
        print("4. Withdraw")
        print("5. Transaction History")
        print("6. Exit")

        Do_what = input("Choose an option: ")

        # Create a New Account, will reset account if account already exists
        if Do_what == "1":
            User = BankAccount()
            User.create_account()

        # This prevents the code from crashing because no User exists
        elif Do_what in ["2", "3", "4", "5"] and User is None:
            print("\nNo account found. Please create an account first.")

        # Prints Account Details
        elif Do_what == "2":
            User.view_account()

        # Deposit a Sum of Money
        elif Do_what == "3":
            User.deposit()

        # Withdraw a Sum of Money
        elif Do_what == "4":
            User.withdraw()

        # Transaction History
        elif Do_what == "5":
            User.transaction_history()

        # Loop ends
        elif Do_what == "6":
            break

        else:
            print("Invalid option. Please try again.")


if __name__ == "__main__":
    main()