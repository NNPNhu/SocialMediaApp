// import React, { useContext, useState } from "react";
// import { ActivityIndicator, Text, View, TextInput, TouchableOpacity, Image, Alert, ScrollView, KeyboardAvoidingView, Platform } from "react-native";
// import * as ImagePicker from "expo-image-picker";
// import API, {endpoints} from "../../data/API";
// import { styles } from "../../../styles";
// import { MyUserContext } from "../../data/MyUserContext";

// const CreatePostScreen = ({ navigation }) => {
//   const [content, setContent] = useState("");
//   const [image, setImage] = useState(null);
//   const [loading, setLoading] = useState(false);
//   const form = new FormData();
//   const [post, setPost] = useState({
//       "title": "",
//       "user": "",
//       "content": "",
//       "avatar": null
//     });
//     const user_loggin = useContext(MyUserContext);
//     console.info(user_loggin);
//     const post_bai = async () => {
//         // console.log(user.username)
//         // dispatch1(SignUpFirebase(user.username, user.password, user.last_name, user.first_name))
    
//         setLoading(true);
//         for (let key in post) {
//          if(key!=='avatar')
//                  {
//                      form.append(key, post[key]);
//                  }
//         }
    
//         try {
//             let res = await API.post(endpoints['posts'], form, {
//               headers: {
//                 'Content-Type': 'multipart/form-data'
//               }
//             });
//             console.info(res.data);
//             navigation.navigate("home")
//             Alert.alert("Thông báo", "Đăng bài thành công!!!");
//           } catch (ex) {
//             console.error("Lỗi đăng ký:", ex.response ? ex.response.data : ex.message);
//             Alert.alert("Lỗi", "Có lỗi xảy ra khi đăng bài!");
//           } finally {
//             setLoading(false);
//           }
          
//       };
    
//       const change = (field, value) => {
//         setPost(post => {
//           return { ...post, [field]: value };
//         });
//       };
//   // Chọn ảnh từ thư viện
//   const pickerImage = async () => {
//       setLoading(true);
//       let { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  
//       if (status !== 'granted') {
//         Alert.alert("Permission Denied");
//       } else {
//         let res = await ImagePicker.launchImageLibraryAsync();
//         if (!res.canceled) {
//           console.log('Đường dẫn ảnh được chọn:', res.assets[0].uri);
//           console.log('Dữ liệu trong biến avatar:', res.assets[0]);
//           setImage(res.assets[0].fileName);
//           form.append('avatar', {
//             uri:res.assets[0].uri,
//             type:res.assets[0].mimeType,
//             name: res.assets[0].fileName,
//           });
  
//           change("avatar", res.assets[0]);
//         }
//       }
//       setLoading(false);
//     };

//     return (
//         <View style={styles.container}>
//           <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
//             <ScrollView>
//               <Text style={styles.subject}>ĐĂNG BÀI</Text>
//               <TextInput value={post.title} onChangeText={t => change("title", t)} placeholder="Tiêu đề" style={styles.input} />
//               <TextInput value={post.content} onChangeText={t => change("content", t)} placeholder="Nội dung" style={styles.input} />
//               {post.avatar ? <Image style={styles.avt} source={{ uri: post.avatar.uri }} /> : ""}
//               {image!==""?<Text style={styles.imageName}>{image}</Text>:<></>}
//               {loading===true?<ActivityIndicator/>:<>
//               <TouchableOpacity onPress={pickerImage} style={styles.input}>
//                    <Text>Click chọn ảnh</Text>
//               </TouchableOpacity>
//                </>}
//               <TouchableOpacity onPress={post_bai}>
//                 <Text style={styles.button}>Đăng bài</Text>
//               </TouchableOpacity>
//             </ScrollView>
//           </KeyboardAvoidingView>
//         </View>
//       );
//     };
//       export default CreatePostScreen;






import React, { useContext, useState } from "react";
import { ActivityIndicator, Text, View, TextInput, TouchableOpacity, Image, Alert, ScrollView, KeyboardAvoidingView, Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import API, { endpoints } from "../../data/API";
import { styles } from "../../../styles";
import { MyUserContext } from "../../data/MyUserContext";
import AsyncStorage from "@react-native-async-storage/async-storage";

const PostScreen = ({ navigation }) => {
  const [img, setImg] = useState("");
  const [loading, setLoading] = useState(false);
  const form = new FormData();
  const [post, setPost] = useState({
    "title": "",
    "content": "", // Giữ lại nội dung
    "user": "",
    "image": null, // Đổi avatar thành image
  });
  const user_loggin = useContext(MyUserContext);
  console.info(user_loggin);

  // Hàm đăng bài với xác thực
  const post_bai = async () => {
    setLoading(true);
    
    // Lấy token từ AsyncStorage
    const token = await AsyncStorage.getItem('token');
    if (!token) {
      Alert.alert("Lỗi", "Vui lòng đăng nhập trước khi đăng bài.");
      setLoading(false);
      return;
    }
    
    // Kiểm tra người dùng có đăng nhập không
    form.append("user", user_loggin.id); // Gắn ID người dùng vào form

    for (let key in post) {
      if (key !== "image") {
        form.append(key, post[key]);
      }
    }

    try {
      // Gửi yêu cầu đăng bài với token trong header
      let res = await API.post(endpoints["posts"], form, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`, // Đưa Bearer token vào header
        },
      });
      
      console.info(res.data);
      navigation.navigate("index");
      Alert.alert("Thông báo", "Đăng bài thành công!!!");
    } catch (ex) {
      console.error("Lỗi đăng bài:", ex.response ? ex.response.data : ex.message);
      Alert.alert("Lỗi", "Có lỗi xảy ra khi đăng bài!");
    } finally {
      setLoading(false);
    }
  };

  const change = (field, value) => {
    setPost(post => {
      return { ...post, [field]: value };
    });
  };

  // Chọn ảnh từ thư viện
  const pickerImage = async () => {
    setLoading(true);
    let { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert("Permission Denied");
    } else {
      let res = await ImagePicker.launchImageLibraryAsync();
      if (!res.canceled) {
        console.log('Đường dẫn ảnh được chọn:', res.assets[0].uri);
        console.log('Dữ liệu trong biến image:', res.assets[0]);
        setImg(res.assets[0].fileName);
        form.append('image', {
          uri: res.assets[0].uri,
          type: res.assets[0].mimeType,
          name: res.assets[0].fileName,
        });

        change("image", res.assets[0]);
      }
    }
    setLoading(false);
  };

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView>
          <Text style={styles.subject}>ĐĂNG BÀI</Text>
          <TextInput
            value={post.title}
            onChangeText={t => change("title", t)}
            placeholder="Tiêu đề"
            style={styles.input}
          />
          <TextInput
            value={post.content}
            onChangeText={t => change("content", t)}
            placeholder="Nội dung"
            style={styles.input}
          />
          {post.image ? <Image style={styles.avt} source={{ uri: post.image.uri }} /> : ""}
          {img !== "" ? <Text style={styles.imgName}>{img}</Text> : <></>}
          {loading === true ? <ActivityIndicator /> : <>
            <TouchableOpacity onPress={pickerImage} style={styles.input}>
              <Text>Click chọn ảnh</Text>
            </TouchableOpacity>
          </>}
          <TouchableOpacity onPress={post_bai}>
            <Text style={styles.button}>Đăng bài</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default PostScreen;


