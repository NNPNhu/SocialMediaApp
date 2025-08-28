import AsyncStorage from "@react-native-async-storage/async-storage";
import { useContext, useState } from "react";
import { KeyboardAvoidingView, Platform, Text, View } from "react-native";
import { Button, TextInput } from "react-native-paper";
import API, { authApis, endpoints } from "../../data/API";
import { MyDispatchContext } from "../../data/MyUserContext";
import { styles } from "../../../styles";


const Login = () => {
    const [user, setUser] = useState({
        "username": "",
        "password": ""
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");  // Thêm state cho thông báo lỗi

    const users = {
        "username": {
            "title": "Tên đăng nhập",
            "field": "username",
            "secure": false,
            "icon": "text"
        }, "password": {
            "title": "Mật khẩu",
            "field": "password",
            "secure": true,
            "icon": "eye"
        }
    }
    const dispatch = useContext(MyDispatchContext);

    const updateUser = (value, field) => {
        setUser({ ...user, [field]: value });
    }

    // const auth = async () => {
    //     const res = await APIs.post(endpoints['login'], {
    //         "client_id": "Vbe8euZZQJoWJ2UzW9wDThg4hJEZHHbhFmnfj7UR",
    //         "client_secret": "cVm4w4hSdy4MtwbP4KuNgXkGPeQJ9yrQdBvXHGR6b3e97F2bYqQ81XJ49FEufzjcw4SKwpuOZQiCLsNelHY1MkuYTGBRcSqtWmSlebSUk27WfyDskCB2VeCQihnEKdZ2",
    //         'grant_type': "password",
    //         ...user
    //     });

    //     await AsyncStorage.setItem('token', res.data.access_token);

    //     console.info(res.data);
    // }

    // const getUser = async () => {
    //     const token = await AsyncStorage.getItem('token');
    //     console.info(token);
    //     user = await  authApis(token).get(endpoints['current-user']);

    //     await AsyncStorage.setItem('user', user.data);
    // }

    // const login = async () => {
    //     try {
    //         setLoading(true);

    //         const res = await API.post(endpoints['login'], {
    //             "client_id": "N5mjYfNhnROekQ2XaNxhHUgDNUahYGx5t7JxfHmh",
    //             "client_secret": "xdBJYbxStDsliD81DJMv2f0t5FgTHm0fpFQRQAYUtPpAq80M91nzyNIgzFfMbL64K0sHvSh6qkabcdZjHjYBqqgHdYIvAl2E6UE6ZtVWKeauPyOd58imaUm9hV8djYRf",
    //             'grant_type': "password",
    //             ...user
    //         });

    //         const token = res.data.access_token;
    //         console.info( res.data.access_token)
    //         await AsyncStorage.setItem('token', res.data.access_token);

    //         setTimeout(async () => {
    //             const storedToken = await AsyncStorage.getItem("token");
    //             console.info("Stored Token:", storedToken);

    //             if (!storedToken) {
    //                 throw new Error("Token không tồn tại.");
    //             }
    //             const userData = await authApis(storedToken).get(endpoints['current-user']);

    //             console.info("User Data:", userData.data);

    //             dispatch({"type": "login", "payload": {"username": userData.data.username}});

    //         }, 500);


    //     } catch (ex) {
    //         if (ex.response) {
    //             // Nếu có phản hồi từ server, in ra lỗi chi tiết
    //             console.error("Lỗi từ server:", ex.response.data);
    //             setError(ex.response.data.detail || "Đã có lỗi xảy ra trong quá trình đăng nhập.");
    //         } else {
    //             setError(ex.message || "Đã có lỗi xảy ra trong quá trình đăng nhập.");
    //         }
    //         console.error("Lỗi đăng nhập:", ex.message || ex);
    //     } finally {
    //         setLoading(false);
    //     }
    // }

    const login = async () => {
        try {
            setLoading(true);
            setError(""); // Đặt lại lỗi trước khi gửi yêu cầu

            const res = await API.post(endpoints['login'], {
                "client_id": "LNzB3eAfCN8X89AZW7dSZyBGCereTCjSSrdBrweR",
                "client_secret": "3Gcdmn5JFBBDafMKv1R8S05OxpYU5xna6y5wTVw5WmcCjiTsa0kscAhePmw5o8L4LtlE1MQQgUsPZEOlR2Cwt5iinjlbyOftoXopN4mCJ2qz70IqaUQcSmLNsMQGiSf7",
                'grant_type': "password",
                ...user
            });

            const token = res.data.access_token;
            console.info("Access Token:", token);
            await AsyncStorage.setItem('token', token);

            setTimeout(async () => {
                const storedToken = await AsyncStorage.getItem("token");
                console.info("Stored Token:", storedToken);

                if (!storedToken) {
                    throw new Error("Token không tồn tại.");
                }

                const userData = await authApis(storedToken).get(endpoints['current-user']);
                console.info("User Data:", userData.data);

                dispatch({
                    "type": "login", "payload": {
                        "username": userData.data.username,
                        "is_superuser": userData.data.is_superuser
                    }
                });
                await AsyncStorage.setItem('user', JSON.stringify(userData.data));

            }, 500);

        } catch (ex) {
            // Kiểm tra chi tiết lỗi mạng
            if (ex.response) {
                console.error("Lỗi từ server:", ex.response.data);
                setError(ex.response.data.detail || "Đã có lỗi xảy ra trong quá trình đăng nhập.");
            } else if (ex.message && ex.message.includes('Network Error')) {
                // Lỗi mạng: không thể kết nối
                console.error("Lỗi mạng:", ex.message);
                setError("Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng.");
            } else {
                // Lỗi khác
                console.error("Lỗi khác:", ex);
                setError(ex.message || "Đã có lỗi xảy ra trong quá trình đăng nhập.");
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            {Object.values(users).map(u => <TextInput right={<TextInput.Icon icon={u.icon} />} key={u.field}
                secureTextEntry={u.secure} style={styles.margin} placeholder={u.title}
                value={user[u.field]} onChangeText={t => updateUser(t, u.field)} />)}


            <Button onPress={login} loading={loading} style={styles.margin}
                icon="account-check" mode="contained">Đăng nhập</Button>
        </KeyboardAvoidingView>
    );
}

export default Login;