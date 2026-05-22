exports.handler = async (event) => {
  return {
    statusCode: 302,
    headers: {
      Location: `/home.html?spotify=connected`
    }
  };
};