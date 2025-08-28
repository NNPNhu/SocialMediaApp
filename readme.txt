git clone -b master https://github.com/NNPNhu/SocialMedia.git
pip install -r requirements.txt
python manage.py makemigrations
python manage.py migrate
python manage.py runserver
mkvirtualenv myvirtualenv --python=/usr/bin/python3.10
ssh-keygen -t rsa -b 4096 -C "hknhithcsbt@gmail.com"
eval "$(ssh-agent -s)"
ssh-add ~/.ssh/id_rsa
cat ~/.ssh/id_rsa.pub

ssh -T git@github.com
chmod 600 ~/.ssh/id_rsa
chmod 644 ~/.ssh/id_rsa.pub
git clone -b master git@github.com:NNPNhu/SocialMedia.git

virtualenv --python=/usr/bin/python3.10 rest_venv
python manage.py runserver 192.168.1.6:8000
python manage.py createsuperuser