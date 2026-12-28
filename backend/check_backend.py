import os
import requests

api_key = 'rnd_82xRJgCHSMGeU8WboNoPIjkLDXdE'
headers = {'Authorization': f'Bearer {api_key}', 'Accept': 'application/json'}

service_id = 'srv-d7o4mo3rjlhs73asijng'

print('Fetching deployment logs...')
# get latest deploy
deploys_res = requests.get(f'https://api.render.com/v1/services/{service_id}/deploys?limit=1', headers=headers)
if deploys_res.status_code == 200:
    deploys = deploys_res.json()
    if deploys:
        print(f'Latest deploy status: {deploys[0]["deploy"]["status"]}')
        if deploys[0]["deploy"]["status"] != "live":
             print("Wait, the backend might not be fully live yet!")

print('Fetching app logs...')
# But there isn't a direct API to get app runtime logs via REST. We might have to see if there's any other way.
# Or maybe I can just test the /api/auth/login endpoint directly from here using curl to see what the 500 is!
