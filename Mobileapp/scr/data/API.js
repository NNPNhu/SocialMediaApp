import axios from "axios";

const API_URL = "http://192.168.1.6:8000"


export const endpoints = {
    'login': '/o/token/',
    'posts': '/posts/',
    'comments':postsId =>`/posts/${postsId}/comments/`,
    // 'post': '/posts/',
    'register': '/users/',
    'current-user': '/users/current-user/',
    'users': '/users/',
    'groups': '/groups/',
    'notifications':'/notifications/',
    'statistics':'/statistics/',
    'resettime':'/reset-password-expiration/',
    'surveys':'/postsurveys/',
    'answers':'/anwsers/',
    'question':'/question',
    
};


export const authApis =  (token) =>  {
    console.info("TEST")
    console.info(token);
    return axios.create({
        baseURL: API_URL, 
        headers: {
            Authorization: `Bearer ${token}`
        }
    })
}

export default axios.create({
    baseURL:API_URL
})