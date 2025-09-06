// export const nowTime = () => {
//     const d = new Date();
//     return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
//   };
  

  export const nowTime = () =>
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  
  export const timeFromISO = (iso) =>
    new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });