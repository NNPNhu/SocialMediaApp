import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#6633CC',
        alignContent: 'center',
        justifyContent: 'center',
        padding:40,
    },
    imagePicker: {
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#000',
        padding: 10,
        borderRadius: 5,
        margin: 10,
    },
    imagePickerText: {
        textAlign: 'center',
        fontSize: 16,
    }
    , row: {
        flexDirection: "row"
    }, subject: {
        fontSize: 30,
        fontWeight: "bold",
        textAlign: "center",
        color: "orange"
    }, m_10: {
        margin: 6
    }, title: {
        fontSize: 16,
        fontWeight: "bold"
    }, thumb: {
        width: 120,
        height: 120
    }, name: {
        color: "green"
    }, input: {
        width: 300,
        backgroundColor: "lightgray",
        padding: 6,
        margin: 5
    }, button: {
        backgroundColor: "orange",
        textAlign:"center",
        color: "darkpurple",
        padding: 10,
       
    },avt:{
              borderRadius: 75,
              width: 100,
              height: 100,
              marginBottom: 10,
              marginLeft: 20,
              marginTop: 20,
              marginRight: 20
    },imgName:{
              backgroundColor: 'lightgray',
              color: 'black',
              padding: 10

          },
});


