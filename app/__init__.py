from flask import Flask
from dotenv import load_dotenv
import os
import logging

# Set up logging
logging.basicConfig(level=logging.INFO)

def create_app():
    load_dotenv()

    app = Flask(__name__)
    app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'fallback-key')
    app.config['DEBUG'] = os.getenv('DEBUG', 'False').lower() == 'true'

    from app.routes.main import bp as main_bp
    app.register_blueprint(main_bp)
    
    with app.app_context():
        from app.routes.main import initialize_gpio
        initialize_gpio()

    return app