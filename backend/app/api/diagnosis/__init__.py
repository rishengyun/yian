from flask import Blueprint

diagnosis_bp = Blueprint('diagnosis', __name__)

from . import image_consultation
from . import voice_consultation
from . import video_consultation
from . import result 