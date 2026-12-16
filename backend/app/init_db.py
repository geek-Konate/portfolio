"""Legacy CLI alias; schema initialization is now explicit and separate from API startup."""
from app.bootstrap_db import main

if __name__ == '__main__':
    main()
