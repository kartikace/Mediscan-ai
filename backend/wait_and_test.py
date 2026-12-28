import os
import requests
import time

api_key = 'rnd_82xRJgCHSMGeU8WboNoPIjkLDXdE'
headers = {'Authorization': f'Bearer {api_key}', 'Accept': 'application/json'}
service_id = 'srv-d7o4mo3rjlhs73asijng'

print('Waiting for deployment to become live...')
while True:
    res = requests.get(f'https://api.render.com/v1/services/{service_id}/deploys?limit=1', headers=headers)
    status = res.json()[0]['deploy']['status']
    print(f'Deploy status: {status}')
    if status == 'live':
        break
    elif status in ('build_failed', 'update_failed', 'canceled'):
        print('Deploy failed!')
        exit(1)
    time.sleep(5)

print('\nTesting login endpoint...')
url = 'https://mediscan-ai-backend-82af.onrender.com/api/auth/login'
data = {'email': 'test@example.com', 'password': 'Test1234', 'captcha_token': ''}
try:
    res = requests.post(url, json=data)
    print(f'Status: {res.status_code}')
    print(f'Body: {res.text}')
except Exception as e:
    print(f'Error: {e}')
